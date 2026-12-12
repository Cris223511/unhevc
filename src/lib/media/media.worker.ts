/// <reference lib="webworker" />
// un mismo worker sirve para leer videos, sacar miniaturas y convertir. la página crea uno para las lecturas
// y otro nuevo para cada conversión, así un fallo en un video no arrastra a los demás.

import { ConversionCanceledError } from 'mediabunny'
import { convertFast, NeedsFallback } from './convertFast'
import { probe, ProbeError, thumbnail } from './probe'
import type { MediaInfo, Plan } from './types'

export type WorkerRequest =
  | { type: 'probe'; id: string; file: File }
  | { type: 'thumb'; id: string; file: File; width: number }
  | { type: 'convert'; id: string; file: File; info: MediaInfo; plan: Plan; handle: FileSystemFileHandle | null }
  | { type: 'cancel' }

export type WorkerReply =
  | { type: 'probed'; id: string; info: MediaInfo }
  | { type: 'probe-failed'; id: string; reason: ProbeError['reason'] }
  | { type: 'thumb'; id: string; blob: Blob | null }
  | { type: 'progress'; id: string; fraction: number; seconds: number }
  | { type: 'converted'; id: string; size: number; buffer?: ArrayBuffer }
  | { type: 'convert-failed'; id: string; fallback: boolean; canceled: boolean; message: string }

const scope = self as unknown as DedicatedWorkerGlobalScope
const post = (msg: WorkerReply, transfer: Transferable[] = []) => scope.postMessage(msg, transfer)
const cancel = new AbortController()

scope.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const msg = e.data
  if (msg.type === 'cancel') {
    cancel.abort()
    return
  }

  if (msg.type === 'probe') {
    try {
      post({ type: 'probed', id: msg.id, info: await probe(msg.file) })
    } catch (err) {
      post({ type: 'probe-failed', id: msg.id, reason: err instanceof ProbeError ? err.reason : 'damaged' })
    }
    return
  }

  if (msg.type === 'thumb') {
    post({ type: 'thumb', id: msg.id, blob: await thumbnail(msg.file, msg.width) })
    return
  }

  // el progreso llega cientos de veces por segundo y la página solo necesita unas diez
  let last = 0
  const progress = (fraction: number, seconds: number) => {
    const now = performance.now()
    if (now - last < 100 && fraction < 1) return
    last = now
    post({ type: 'progress', id: msg.id, fraction, seconds })
  }
  try {
    const result = await convertFast(msg.file, msg.info, msg.plan, msg.handle, progress, cancel.signal)
    post({ type: 'converted', id: msg.id, size: result.size, buffer: result.buffer }, result.buffer ? [result.buffer] : [])
  } catch (err) {
    const canceled = err instanceof ConversionCanceledError || cancel.signal.aborted
    // cualquier fallo de WebCodecs que no sea una cancelación se reintenta con ffmpeg, que no depende de la tarjeta gráfica
    post({
      type: 'convert-failed',
      id: msg.id,
      canceled,
      fallback: !canceled,
      message: err instanceof NeedsFallback ? `fallback:${err.message}` : String((err as Error)?.message ?? err),
    })
  }
}
