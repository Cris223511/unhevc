// dónde se escriben los videos convertidos. en Chrome y Edge se puede elegir una carpeta del equipo y cada
// video se guarda ahí en cuanto termina. en el resto de navegadores se escribe en el almacenamiento privado
// del sitio (OPFS), que también vive en el disco, y desde ahí se descarga. ninguno de los dos caminos guarda
// el video entero en memoria.

import { uniqueName } from './media/plan'

export type Destination =
  | { kind: 'folder'; dir: FileSystemDirectoryHandle }
  | { kind: 'browser'; dir: FileSystemDirectoryHandle }
  | { kind: 'memory' }

type DirectoryPicker = (options?: { id?: string; mode?: 'read' | 'readwrite'; startIn?: string }) => Promise<FileSystemDirectoryHandle>

/** el navegador permite elegir una carpeta del equipo y escribir en ella */
export const canPickFolder = typeof window !== 'undefined' && 'showDirectoryPicker' in window

/** abre el selector de carpetas. devuelve null si la persona lo cierra sin elegir */
export async function pickFolder(): Promise<FileSystemDirectoryHandle | null> {
  try {
    const picker = (window as unknown as { showDirectoryPicker: DirectoryPicker }).showDirectoryPicker
    return await picker({ id: 'unhevc-salida', mode: 'readwrite', startIn: 'videos' })
  } catch {
    return null
  }
}

/** carpeta del almacenamiento privado del sitio donde quedan los resultados de esta visita */
const BROWSER_DIR = 'convertidos'

export async function browserDestination(): Promise<Destination> {
  try {
    const root = await navigator.storage.getDirectory()
    const dir = await root.getDirectoryHandle(BROWSER_DIR, { create: true })
    // comprueba que se puede escribir, porque algunos navegadores en modo privado lo niegan recién aquí
    const probe = await dir.getFileHandle('.prueba', { create: true })
    const w = await probe.createWritable()
    await w.close()
    await dir.removeEntry('.prueba')
    return { kind: 'browser', dir }
  } catch {
    return { kind: 'memory' }
  }
}

/** borra lo que quedó de visitas anteriores en el almacenamiento privado, que no se ve desde fuera y ocupa disco */
export async function clearBrowserStorage() {
  try {
    const root = await navigator.storage.getDirectory()
    await root.removeEntry(BROWSER_DIR, { recursive: true })
  } catch {
    /* no había nada que borrar */
  }
}

async function exists(dir: FileSystemDirectoryHandle, name: string): Promise<boolean> {
  try {
    await dir.getFileHandle(name)
    return true
  } catch {
    return false
  }
}

/** nombres ya prometidos a otros videos del mismo lote que todavía no se escribieron */
const reserved = new Set<string>()

/**
 * prepara el archivo de salida respetando la subcarpeta de origen. si ya existe uno con ese nombre se usa otro,
 * así nunca se reemplaza un archivo, ni siquiera cuando se guarda en la misma carpeta de los originales.
 */
export async function createOutput(dest: Destination, folder: string, original: string): Promise<{ name: string; handle: FileSystemFileHandle | null }> {
  if (dest.kind === 'memory') {
    const name = uniqueName(original, (n) => reserved.has(`${folder}/${n}`))
    reserved.add(`${folder}/${name}`)
    return { name, handle: null }
  }
  let dir = dest.dir
  for (const part of folder.split('/').filter(Boolean)) dir = await dir.getDirectoryHandle(part, { create: true })
  // cada candidato se consulta en el disco, y el primero que no existe ni está prometido es el que se usa
  const taken = new Set<string>()
  let name = ''
  for (;;) {
    name = uniqueName(original, (n) => taken.has(n) || reserved.has(`${folder}/${n}`))
    if (!(await exists(dir, name))) break
    taken.add(name)
  }
  reserved.add(`${folder}/${name}`)
  const handle = await dir.getFileHandle(name, { create: true })
  return { name, handle }
}

/** si la conversión falla o se cancela, el archivo vacío o a medias se elimina */
export async function discardOutput(dest: Destination, folder: string, name: string) {
  reserved.delete(`${folder}/${name}`)
  if (dest.kind === 'memory') return
  try {
    let dir = dest.dir
    for (const part of folder.split('/').filter(Boolean)) dir = await dir.getDirectoryHandle(part)
    await dir.removeEntry(name)
  } catch {
    /* ya no estaba */
  }
}

export function releaseName(folder: string, name: string) {
  reserved.delete(`${folder}/${name}`)
}

/** descarga un archivo con su nombre, sin abrirlo en otra pestaña */
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  // el enlace se libera un rato después, cuando la descarga ya empezó
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
