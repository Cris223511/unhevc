// motor de respaldo con ffmpeg compilado a WebAssembly. entra con los formatos que WebCodecs no lee (AVI, WMV,
// FLV, MPG) y cuando el equipo no puede decodificar HEVC con la tarjeta gráfica. es más lento porque todo lo
// hace el procesador, pero funciona en cualquier navegador moderno. este módulo se carga solo si hace falta.

import { FFFSType, FFmpeg } from '@ffmpeg/ffmpeg'
import { toBlobURL } from '@ffmpeg/util'
import type { MediaInfo, Plan, QualityLevel } from './types'

/** ffmpeg trabaja en la memoria del navegador, y por encima de este peso el resultado podría no caber */
export const FFMPEG_MAX_BYTES = 2 * 1024 ** 3

/** calidad constante de x264 para cada nivel. menos es mejor, y 20 ya no se distingue del original a simple vista */
const CRF: Record<QualityLevel, string> = { max: '18', same: '20', light: '23' }

/**
 * hilos del codificador en la versión multihilo. con más, x264 pide hilos que el núcleo no tiene preparados
 * y la conversión se queda esperando para siempre sin dar error
 */
const THREADS = '4'

let instance: FFmpeg | null = null
let multiThread = false
let loading: Promise<FFmpeg> | null = null

/** carga ffmpeg una sola vez. la versión multihilo usa varios núcleos y solo está disponible con la página aislada */
function load(): Promise<FFmpeg> {
  if (instance) return Promise.resolve(instance)
  loading ??= (async () => {
    const ff = new FFmpeg()
    const multi = typeof SharedArrayBuffer !== 'undefined' && self.crossOriginIsolated
    // el núcleo se sirve desde public/ffmpeg, adonde lo copia scripts/copiar-ffmpeg.mjs. se entrega como blob
    // porque los hilos de ffmpeg lo vuelven a cargar desde esa dirección y así todos ven el mismo archivo
    const base = `${location.origin}/ffmpeg/${multi ? 'mt' : 'st'}/`
    await ff.load({
      coreURL: await toBlobURL(`${base}ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${base}ffmpeg-core.wasm`, 'application/wasm'),
      ...(multi ? { workerURL: await toBlobURL(`${base}ffmpeg-core.worker.js`, 'text/javascript') } : {}),
    })
    instance = ff
    multiThread = multi
    return ff
  })().finally(() => (loading = null))
  return loading
}

/** al cancelar se termina el worker de ffmpeg entero, y el siguiente trabajo lo vuelve a cargar */
function discard() {
  instance?.terminate()
  instance = null
}

/** lo que ffmpeg dice de cada pista al abrir el archivo, que es más fiable que la cabecera leída a mano */
export function parseStreams(log: string): { video: string | null; audio: string | null; duration: number } {
  const video = /Stream #\d+:\d+[^:]*: Video: (\w+)/.exec(log)?.[1] ?? null
  const audio = /Stream #\d+:\d+[^:]*: Audio: (\w+)/.exec(log)?.[1] ?? null
  const d = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(log)
  const duration = d ? Number(d[1]) * 3600 + Number(d[2]) * 60 + Number(d[3]) : 0
  return { video, audio, duration }
}

/** segundos ya procesados según la línea de estado que ffmpeg escribe mientras trabaja */
export function parseTime(line: string): number | null {
  const m = /time=\s*(-?\d+):(\d+):(\d+(?:\.\d+)?)/.exec(line)
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null
}

/** argumentos de ffmpeg para dejar el video en H.264 y AAC dentro de un MP4 */
export function buildArgs(
  input: string,
  output: string,
  streams: { video: string | null; audio: string | null },
  plan: Plan,
  level: QualityLevel,
  threads?: string,
): string[] {
  const video =
    streams.video === 'h264'
      ? ['-c:v', 'copy']
      : [
          '-c:v', 'libx264', '-preset', 'veryfast', '-crf', CRF[level], '-profile:v', 'high', '-pix_fmt', 'yuv420p',
          // un cuadro completo cada dos segundos, igual que el motor rápido, para que adelantar sea inmediato
          '-force_key_frames', 'expr:gte(t,n_forced*2)',
          ...(threads ? ['-threads', threads] : []),
          ...(plan.scaleTo ? ['-vf', `scale=${plan.scaleTo.width}:${plan.scaleTo.height}`] : []),
        ]
  const audio = !streams.audio ? ['-an'] : streams.audio === 'aac' || streams.audio === 'mp3' ? ['-c:a', 'copy'] : ['-c:a', 'aac', '-b:a', '192k']
  return ['-hide_banner', '-nostdin', '-i', input, '-map', '0:v:0', '-map', '0:a:0?', '-map_metadata', '0', ...video, ...audio, '-f', 'mp4', output]
}

export async function convertFfmpeg(
  file: File,
  info: MediaInfo,
  plan: Plan,
  level: QualityLevel,
  handle: FileSystemFileHandle | null,
  onProgress: (fraction: number, seconds: number) => void,
  signal: AbortSignal,
): Promise<{ size: number; buffer?: ArrayBuffer }> {
  if (file.size > FFMPEG_MAX_BYTES) throw new Error('tooBigForFallback')
  const ff = await load()
  if (signal.aborted) throw new DOMException('cancelado', 'AbortError')

  // el original se monta tal cual, sin copiarlo a la memoria de ffmpeg
  const dir = '/entrada'
  const out = '/salida.mp4'
  await ff.createDir(dir).catch(() => undefined)
  await ff.mount(FFFSType.WORKERFS, { files: [file] }, dir)
  const inPath = `${dir}/${file.name}`

  let log = ''
  const onLog = ({ message }: { message: string }) => {
    log += message + '\n'
    const t = parseTime(message)
    const total = info.duration || parseStreams(log).duration
    if (t !== null && total > 0) onProgress(Math.min(0.99, t / total), t)
  }
  const stop = () => discard()
  signal.addEventListener('abort', stop)
  ff.on('log', onLog)
  try {
    // una primera pasada sin salida solo para que ffmpeg describa las pistas del archivo
    await ff.exec(['-hide_banner', '-i', inPath])
    const streams = parseStreams(log)
    if (!streams.video) throw new Error('noVideoTrack')
    log = ''
    const code = await ff.exec(buildArgs(inPath, out, streams, plan, level, multiThread ? THREADS : undefined))
    if (signal.aborted) throw new DOMException('cancelado', 'AbortError')
    if (code !== 0) throw new Error(`ffmpeg terminó con el código ${code}`)
    const data = (await ff.readFile(out)) as Uint8Array
    await ff.deleteFile(out).catch(() => undefined)
    onProgress(1, info.duration)

    if (!handle) {
      // se copia a un búfer propio, porque el de ffmpeg puede estar compartido entre hilos
      const copy = new Uint8Array(data.byteLength)
      copy.set(data)
      return { size: copy.byteLength, buffer: copy.buffer }
    }
    const writable = await handle.createWritable()
    try {
      await writable.write(data as Uint8Array<ArrayBuffer>)
      await writable.close()
    } catch (e) {
      await writable.abort().catch(() => undefined)
      throw e
    }
    return { size: data.byteLength }
  } finally {
    signal.removeEventListener('abort', stop)
    if (instance === ff) {
      ff.off('log', onLog)
      await ff.unmount(dir).catch(() => undefined)
    }
  }
}
