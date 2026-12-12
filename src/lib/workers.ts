// puente entre la página y los workers de video. las lecturas y miniaturas comparten dos workers fijos, y cada
// conversión usa uno propio que se termina al acabar, así un fallo no deja nada colgado para el siguiente.

import MediaWorker from './media/media.worker?worker'
import type { WorkerReply, WorkerRequest } from './media/media.worker'
import type { MediaInfo, Plan } from './media/types'

type Pending = { resolve: (r: WorkerReply) => void }

/** las peticiones que atiende el grupo fijo, sin el identificador, que se pone al enviarlas */
type PoolRequest = { type: 'probe'; file: File } | { type: 'thumb'; file: File; width: number }

/** grupo de workers que reparten las peticiones de lectura entre todos */
class ProbePool {
  private workers: Worker[] = []
  private pending = new Map<string, Pending>()
  private turn = 0
  private seq = 0

  private ensure() {
    if (this.workers.length) return
    for (let i = 0; i < 2; i++) {
      const w = new MediaWorker()
      w.onmessage = (e: MessageEvent<WorkerReply>) => {
        const id = 'id' in e.data ? e.data.id : ''
        const p = this.pending.get(id)
        if (p) {
          this.pending.delete(id)
          p.resolve(e.data)
        }
      }
      this.workers.push(w)
    }
  }

  request(msg: PoolRequest): Promise<WorkerReply> {
    this.ensure()
    const id = String(++this.seq)
    const w = this.workers[this.turn++ % this.workers.length]
    return new Promise((resolve) => {
      this.pending.set(id, { resolve })
      w.postMessage({ ...msg, id } as WorkerRequest)
    })
  }
}

const pool = new ProbePool()

export async function probeFile(file: File) {
  const r = await pool.request({ type: 'probe', file })
  if (r.type === 'probed') return { ok: true as const, info: r.info }
  return { ok: false as const, reason: r.type === 'probe-failed' ? r.reason : ('damaged' as const) }
}

/** miniatura con un tope de espera, para que un video raro no detenga la fila */
export async function thumbFile(file: File, width = 320): Promise<Blob | null> {
  const timeout = new Promise<null>((ok) => setTimeout(() => ok(null), 6000))
  const r = await Promise.race([pool.request({ type: 'thumb', file, width }), timeout])
  return r && r.type === 'thumb' ? r.blob : null
}

/** el motor rápido no pudo con el video y hay que intentarlo con ffmpeg */
export class FallbackNeeded extends Error {}
export class Canceled extends Error {}

export function convertInWorker(
  file: File,
  info: MediaInfo,
  plan: Plan,
  handle: FileSystemFileHandle | null,
  onProgress: (fraction: number, seconds: number) => void,
  signal: AbortSignal,
): Promise<{ size: number; buffer?: ArrayBuffer }> {
  const w = new MediaWorker()
  return new Promise<{ size: number; buffer?: ArrayBuffer }>((resolve, reject) => {
    const cancel = () => w.postMessage({ type: 'cancel' } satisfies WorkerRequest)
    signal.addEventListener('abort', cancel, { once: true })
    w.onerror = (e) => reject(new FallbackNeeded(e.message))
    w.onmessage = (e: MessageEvent<WorkerReply>) => {
      const m = e.data
      if (m.type === 'progress') onProgress(m.fraction, m.seconds)
      else if (m.type === 'converted') resolve({ size: m.size, buffer: m.buffer })
      else if (m.type === 'convert-failed') reject(m.canceled ? new Canceled() : new FallbackNeeded(m.message))
    }
    w.postMessage({ type: 'convert', id: '1', file, info, plan, handle } satisfies WorkerRequest)
  }).finally(() => w.terminate())
}
