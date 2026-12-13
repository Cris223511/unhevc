// la cola de trabajo. lee cada video que llega, decide qué hacer con él y, al pulsar Convertir, los procesa
// de uno en uno. uno a la vez es lo más rápido en la práctica, porque la tarjeta gráfica ya trabaja al máximo
// con un solo video y hay equipos que no admiten dos decodificadores de HEVC al mismo tiempo.

import { Zip, ZipPassThrough } from 'fflate'
import { sortIncoming, type Incoming } from './intake'
import { makePlan } from './media/plan'
import {
  browserDestination,
  canPickFolder,
  createOutput,
  discardOutput,
  downloadBlob,
  pickFolder,
  type Destination,
} from './output'
import { reportConverted } from './stats'
import { Canceled, convertInWorker, FallbackNeeded, probeFile, thumbFile } from './workers'
import { useSettings } from '../store/settings'
import { getItem, useWorkspace, type Item } from '../store/workspace'

let seq = 0
const ws = () => useWorkspace.getState()

/* ---------- lectura de lo que llega ---------- */

const probeQueue: string[] = []
let probing = 0

export async function addIncoming(incoming: Incoming[]) {
  if (!incoming.length) return
  const { videos, skipped } = await sortIncoming(incoming)
  const items: Item[] = videos.map(({ file, folder }) => ({ id: `v${++seq}`, file, folder, status: 'probing', progress: 0, seconds: 0 }))
  ws().addItems(items, skipped)
  probeQueue.push(...items.map((i) => i.id))
  pumpProbes()
}

// cuatro lecturas en vuelo bastan para que la lista se complete rápido sin saturar el disco
function pumpProbes() {
  while (probing < 4 && probeQueue.length) {
    const id = probeQueue.shift()!
    probing++
    void probeOne(id).finally(() => {
      probing--
      pumpProbes()
    })
  }
}

async function probeOne(id: string) {
  const it = getItem(id)
  if (!it) return
  const r = await probeFile(it.file)
  if (!getItem(id)) return
  if (!r.ok) {
    ws().update(id, { status: 'error', error: r.reason })
    return
  }
  const plan = makePlan(r.info, useSettings.getState().settings.quality)
  ws().update(id, { info: r.info, plan, status: plan.action === 'none' ? 'compatible' : 'ready' })
}

// al cambiar la calidad se recalcula lo que falta convertir, así el peso estimado de cada fila está al día
useSettings.subscribe((now, before) => {
  if (now.settings.quality === before.settings.quality) return
  for (const it of ws().items) {
    if (it.info && (it.status === 'ready' || it.status === 'canceled')) ws().update(it.id, { plan: makePlan(it.info, now.settings.quality) })
  }
})

/* ---------- miniaturas ---------- */

const thumbing = new Set<string>()

/** pide la miniatura de una fila visible. mientras se convierte no se piden, para no competir por el decodificador */
export function requestThumb(id: string) {
  const it = getItem(id)
  if (!it || it.thumb || thumbing.has(id) || ws().running) return
  if (!it.info?.decodable) return
  thumbing.add(id)
  void thumbFile(it.file).then((blob) => {
    thumbing.delete(id)
    if (blob && getItem(id)) ws().update(id, { thumb: URL.createObjectURL(blob) })
  })
}

/* ---------- destino ---------- */

/** abre el selector de carpeta. debe llamarse directo desde un clic, sin esperas antes */
export async function chooseFolder(): Promise<boolean> {
  const dir = await pickFolder()
  if (!dir) return false
  ws().setDest({ kind: 'folder', dir }, dir.name)
  return true
}

type PermissionDir = FileSystemDirectoryHandle & {
  queryPermission?: (d: { mode: 'readwrite' }) => Promise<PermissionState>
  requestPermission?: (d: { mode: 'readwrite' }) => Promise<PermissionState>
}

async function ensureDestination(): Promise<Destination | null> {
  const wantFolder = useSettings.getState().settings.save === 'folder' && canPickFolder
  const current = ws().dest
  if (wantFolder) {
    if (current?.kind === 'folder') {
      // el permiso de escritura puede haber caducado si la pestaña estuvo mucho tiempo abierta
      const dir = current.dir as PermissionDir
      if ((await dir.queryPermission?.({ mode: 'readwrite' })) === 'granted') return current
      if ((await dir.requestPermission?.({ mode: 'readwrite' })) === 'granted') return current
    }
    return (await chooseFolder()) ? ws().dest : null
  }
  if (current && current.kind !== 'folder') return current
  const dest = await browserDestination()
  ws().setDest(dest)
  return dest
}

/* ---------- conversión ---------- */

let controller: AbortController | null = null

export function cancelConversion() {
  controller?.abort()
}

/** motivo de un fallo, con las claves que traduce la interfaz */
function errorKey(e: unknown): string {
  const msg = String((e as Error)?.message ?? e)
  if (msg.includes('tooBigForFallback')) return 'tooBigForFallback'
  if (msg.includes('noVideoTrack')) return 'noVideoTrack'
  if (msg.includes('NotAllowedError') || msg.includes('permission')) return 'permission'
  if (msg.includes('QuotaExceeded') || msg.includes('quota')) return 'diskFull'
  return 'failed'
}

export async function startConversion() {
  if (ws().running) return
  const dest = await ensureDestination()
  if (!dest) return
  const queue = ws().items.filter((i) => i.status === 'ready' || i.status === 'canceled')
  if (!queue.length) return

  controller = new AbortController()
  const signal = controller.signal
  ws().setRunning(true)
  ws().setRun({
    startedAt: performance.now(),
    totalSeconds: queue.reduce((s, i) => s + (i.info?.duration ?? 0), 0),
    doneSeconds: 0,
    total: queue.length,
    done: 0,
    failed: 0,
    written: 0,
    currentId: null,
  })
  for (const it of queue) ws().update(it.id, { status: 'ready', progress: 0, seconds: 0 })

  let converted = 0
  for (const { id } of queue) {
    if (signal.aborted) break
    const it = getItem(id)
    if (!it || it.status !== 'ready' || !it.info) continue
    if (await convertOne(it, dest, signal)) converted++
  }
  // lo que quedó en espera al cancelar vuelve a estar disponible para la próxima vez
  if (signal.aborted) for (const { id } of queue) if (getItem(id)?.status === 'ready') ws().update(id, { status: 'canceled' })

  reportConverted(converted)
  ws().patchRun({ currentId: null, finishedAt: performance.now() })
  ws().setRunning(false)
  controller = null
}

async function convertOne(it: Item, dest: Destination, signal: AbortSignal): Promise<boolean> {
  const { id, file, folder } = it
  const info = it.info!
  const level = useSettings.getState().settings.quality
  const plan = makePlan(info, level)
  ws().update(id, { status: 'working', progress: 0, seconds: 0, plan, engine: plan.engine, error: undefined })
  ws().patchRun({ currentId: id })

  // la miniatura de la fila en curso se saca antes de empezar, cuando el decodificador todavía está libre
  if (!it.thumb && info.decodable) {
    const blob = await thumbFile(file)
    if (blob) ws().update(id, { thumb: URL.createObjectURL(blob) })
  }

  let name = ''
  const t0 = performance.now()
  const onProgress = (fraction: number, seconds: number) => ws().update(id, { progress: fraction, seconds })
  try {
    const out = await createOutput(dest, folder, file.name)
    name = out.name
    let engine = plan.engine
    let res: { size: number; buffer?: ArrayBuffer } | null = null
    if (engine === 'fast') {
      try {
        res = await convertInWorker(file, info, plan, out.handle, onProgress, signal)
      } catch (e) {
        if (!(e instanceof FallbackNeeded)) throw e
        console.warn(`el motor rápido no pudo con ${file.name}, se intenta con ffmpeg:`, e.message)
        engine = 'ffmpeg'
        ws().update(id, { progress: 0, seconds: 0, engine })
      }
    }
    if (!res) {
      const { convertFfmpeg } = await import('./media/convertFfmpeg')
      res = await convertFfmpeg(file, info, { ...plan, engine: 'ffmpeg' }, level, out.handle, onProgress, signal)
    }
    const blob = res.buffer ? new Blob([res.buffer], { type: 'video/mp4' }) : undefined
    ws().update(id, { status: 'done', progress: 1, seconds: info.duration, engine, out: { name, size: res.size, handle: out.handle, blob, ms: performance.now() - t0 } })
    const run = ws().run!
    ws().patchRun({ done: run.done + 1, doneSeconds: run.doneSeconds + info.duration, written: run.written + res.size })
    return true
  } catch (e) {
    if (name) await discardOutput(dest, folder, name)
    if (signal.aborted || e instanceof Canceled) {
      ws().update(id, { status: 'canceled', progress: 0, seconds: 0 })
    } else {
      console.error(`no se pudo convertir ${file.name}:`, e)
      ws().update(id, { status: 'error', error: errorKey(e), progress: 0 })
      const run = ws().run!
      ws().patchRun({ failed: run.failed + 1, doneSeconds: run.doneSeconds + info.duration })
    }
    return false
  }
}

/** vuelve a poner en la cola un video que falló */
export function retry(id: string) {
  const it = getItem(id)
  if (it?.info) ws().update(id, { status: 'ready', error: undefined, progress: 0 })
}

/* ---------- descargas ---------- */

export async function resultFile(it: Item): Promise<Blob | null> {
  if (it.out?.blob) return it.out.blob
  if (it.out?.handle) return await it.out.handle.getFile()
  return null
}

export async function downloadItem(it: Item) {
  const blob = await resultFile(it)
  if (blob && it.out) downloadBlob(blob, it.out.name)
}

/**
 * baja los videos convertidos uno tras otro. la pausa entre cada uno evita que el navegador tome las
 * descargas seguidas como una ráfaga y descarte alguna. la primera vez Chrome pide permiso para descargar
 * varios archivos desde la página.
 */
export async function downloadEach() {
  const done = ws().items.filter((i) => i.status === 'done' && i.out)
  for (const it of done) {
    await downloadItem(it)
    await new Promise((ok) => setTimeout(ok, 700))
  }
}

/** por encima de este total los zip necesitan una extensión que muchos programas no leen, y se baja uno por uno */
const ZIP_LIMIT = 3.8 * 1024 ** 3

export async function downloadAll(onProgress?: (fraction: number) => void) {
  const done = ws().items.filter((i) => i.status === 'done' && i.out)
  if (!done.length) return
  if (done.length === 1) return downloadItem(done[0])
  const total = done.reduce((s, i) => s + i.out!.size, 0)
  if (total > ZIP_LIMIT) return downloadEach()

  // el zip se arma en el almacenamiento privado del sitio, que está en el disco, o en memoria si no hay otro remedio
  const dest = ws().dest
  const zipHandle = dest?.kind === 'browser' ? await dest.dir.getFileHandle('unhevc.zip', { create: true }) : null
  const writable = zipHandle ? await zipHandle.createWritable() : null
  const chunks: Uint8Array[] = []
  let chain = Promise.resolve()
  const zip = new Zip((err, chunk) => {
    if (err) throw err
    chain = chain.then(() => (writable ? writable.write(chunk as Uint8Array<ArrayBuffer>) : void chunks.push(chunk)))
  })
  let written = 0
  for (const it of done) {
    const blob = (await resultFile(it))!
    // los videos ya están comprimidos, así que se guardan sin volver a comprimir y con la fecha del original
    const entry = new ZipPassThrough(it.folder ? `${it.folder}/${it.out!.name}` : it.out!.name)
    entry.mtime = it.file.lastModified
    zip.add(entry)
    const reader = blob.stream().getReader()
    for (;;) {
      const { done: end, value } = await reader.read()
      if (end) break
      entry.push(value)
      written += value.byteLength
      onProgress?.(written / total)
      await chain
    }
    entry.push(new Uint8Array(0), true)
  }
  zip.end()
  await chain
  // fecha y hora locales hasta el segundo, para que dos descargas del mismo día no salgan con el mismo nombre.
  // Windows no acepta dos puntos en un nombre de archivo, por eso la hora va separada con guiones
  const d = new Date()
  const two = (n: number) => String(n).padStart(2, '0')
  const stamp = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}_${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}`
  if (writable && zipHandle) {
    await writable.close()
    downloadBlob(await zipHandle.getFile(), `unhevc_${stamp}.zip`)
  } else downloadBlob(new Blob(chunks as BlobPart[], { type: 'application/zip' }), `unhevc_${stamp}.zip`)
}
