// entrada de archivos por arrastrar y soltar (con carpetas), por el selector de archivos y por el de carpetas.
// todo termina como una lista plana de archivos con la carpeta de la que vienen, y lo que no es video se
// aparta antes de llegar a la lista, mirando sus primeros bytes y no su extensión.

import { sniffContainer, SNIFF_BYTES } from './media/signature'

export interface Incoming {
  file: File
  /** carpeta relativa desde la que se soltó, vacía para los archivos sueltos */
  folder: string
}

export interface Skipped {
  name: string
  folder: string
  size: number
}

/** archivos que los sistemas dejan en las carpetas y que nadie quiere ver como descartados */
const JUNK = /^(desktop\.ini|thumbs\.db|\.ds_store|\._.*)$/i

/** tope de archivos que se recorren al soltar una carpeta, para no quedarse atrapado en un disco entero */
const MAX_WALK = 100_000

type FsEntry = {
  isFile: boolean
  isDirectory: boolean
  name: string
  file?: (ok: (f: File) => void, err: (e: unknown) => void) => void
  createReader?: () => { readEntries(ok: (e: FsEntry[]) => void, err: (e: unknown) => void): void }
}

/** debe llamarse de forma síncrona dentro del evento drop, porque las entradas dejan de existir tras el primer await */
export function entriesFromDrop(dt: DataTransfer): { entries: FsEntry[]; files: File[] } {
  const entries: FsEntry[] = []
  const files: File[] = []
  for (const item of Array.from(dt.items ?? [])) {
    if (item.kind !== 'file') continue
    const entry = (item as DataTransferItem & { webkitGetAsEntry?: () => FsEntry | null }).webkitGetAsEntry?.()
    if (entry) entries.push(entry)
    else {
      const f = item.getAsFile()
      if (f) files.push(f)
    }
  }
  if (!entries.length && !files.length) files.push(...Array.from(dt.files))
  return { entries, files }
}

export async function walkEntries(entries: FsEntry[], files: File[]): Promise<Incoming[]> {
  let count = 0

  async function walk(entry: FsEntry, folder: string): Promise<Incoming[]> {
    if (count >= MAX_WALK) return []
    if (entry.isFile && entry.file) {
      count++
      const file = await new Promise<File | null>((ok) => entry.file!(ok, () => ok(null)))
      return file ? [{ file, folder }] : []
    }
    if (!entry.isDirectory || !entry.createReader) return []
    const reader = entry.createReader()
    const children: FsEntry[] = []
    // readEntries entrega los hijos en tandas de unos cien, así que se llama hasta que devuelve una vacía
    for (;;) {
      const batch = await new Promise<FsEntry[]>((ok) => reader.readEntries(ok, () => ok([])))
      if (!batch.length) break
      children.push(...batch)
    }
    const inner = folder ? `${folder}/${entry.name}` : entry.name
    const nested = await Promise.all(children.map((c) => walk(c, inner)))
    return nested.flat()
  }

  const fromEntries = (await Promise.all(entries.map((e) => walk(e, '')))).flat()
  return [...fromEntries, ...files.map((file) => ({ file, folder: '' }))]
}

/** lo elegido en un selector, donde el de carpetas trae la ruta de cada archivo en webkitRelativePath */
export function incomingFromInput(list: FileList): Incoming[] {
  return Array.from(list, (file) => {
    const rel = file.webkitRelativePath || ''
    const cut = rel.lastIndexOf('/')
    return { file, folder: cut > 0 ? rel.slice(0, cut) : '' }
  })
}

const byName = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

/**
 * el navegador no entrega los archivos en el orden en que se ven en la carpeta (Windows suele poner primero
 * el último que se tocó), así que cada tanda se acomoda del video más antiguo al más reciente según su fecha
 * de modificación. si dos comparten fecha manda el nombre, comparando los números como números para que
 * VID_2 quede antes que VID_10.
 */
export function oldestFirst(incoming: Incoming[]): Incoming[] {
  return incoming.slice().sort(
    (a, b) =>
      a.file.lastModified - b.file.lastModified ||
      byName.compare(a.folder, b.folder) ||
      byName.compare(a.file.name, b.file.name),
  )
}

/** separa los videos de todo lo demás leyendo unos pocos kilobytes de cada archivo, varios a la vez */
export async function sortIncoming(incoming: Incoming[]): Promise<{ videos: Incoming[]; skipped: Skipped[] }> {
  const videos: Incoming[] = []
  const skipped: Skipped[] = []
  const queue = oldestFirst(incoming.filter((i) => !JUNK.test(i.file.name)))
  let next = 0
  const verdicts: boolean[] = new Array(queue.length)
  async function lane() {
    while (next < queue.length) {
      const i = next++
      const head = new Uint8Array(await queue[i].file.slice(0, SNIFF_BYTES).arrayBuffer().catch(() => new ArrayBuffer(0)))
      verdicts[i] = sniffContainer(head) !== null
    }
  }
  await Promise.all(Array.from({ length: 8 }, lane))
  // las dos listas conservan ese orden, que es también el de la conversión y el de las descargas
  queue.forEach((inc, i) => {
    if (verdicts[i]) videos.push(inc)
    else skipped.push({ name: inc.file.name, folder: inc.folder, size: inc.file.size })
  })
  return { videos, skipped }
}
