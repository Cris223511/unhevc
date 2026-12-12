// lee la cabecera de un video para saber qué contiene. corre dentro de un worker, así que leer cientos de
// archivos no frena la página. no decodifica la imagen, solo consulta los datos del contenedor.

import { ALL_FORMATS, BlobSource, CanvasSink, Input } from 'mediabunny'
import { parseAvi, parseFlv } from './legacy'
import { FAST_CONTAINERS, sniffContainer, SNIFF_BYTES, type Container } from './signature'
import type { MediaInfo } from './types'

/** motivo por el que un archivo no se puede procesar, que la interfaz traduce */
export class ProbeError extends Error {
  constructor(public reason: 'notVideo' | 'noVideoTrack' | 'damaged') {
    super(reason)
  }
}

const EMPTY: Omit<MediaInfo, 'container'> = {
  videoCodec: 'unknown',
  audioCodec: null,
  width: 0,
  height: 0,
  rotation: 0,
  fps: 0,
  duration: 0,
  videoBitrate: 0,
  hdr: false,
  decodable: false,
}

/** las variantes de pcm se agrupan, porque para decidir basta con saber que no es AAC ni MP3 */
const simplifyAudio = (codec: string | null) => (codec?.startsWith('pcm') ? 'pcm' : codec)

/** los contenedores que mediabunny no abre se describen con lo que dicen sus propias cabeceras */
async function probeLegacy(file: File, container: Container): Promise<MediaInfo> {
  const head = new Uint8Array(await file.slice(0, 512 * 1024).arrayBuffer())
  const base = { ...EMPTY, container }
  switch (container) {
    case 'avi':
      return { ...base, ...parseAvi(head) }
    case 'flv':
      return { ...base, ...parseFlv(head) }
    case 'wmv':
      return { ...base, videoCodec: 'wmv', audioCodec: 'wma' }
    case 'mpeg':
      return { ...base, videoCodec: 'mpeg2', audioCodec: 'mp2' }
    default:
      return base
  }
}

export async function probe(file: File): Promise<MediaInfo> {
  const head = new Uint8Array(await file.slice(0, SNIFF_BYTES).arrayBuffer())
  const container = sniffContainer(head)
  if (!container) throw new ProbeError('notVideo')
  if (!FAST_CONTAINERS.has(container)) return probeLegacy(file, container)

  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })
  try {
    let video
    try {
      video = await input.getPrimaryVideoTrack()
    } catch {
      // la firma es de video pero la estructura está rota, como pasa con una copia que se cortó a la mitad
      throw new ProbeError('damaged')
    }
    if (!video) throw new ProbeError('noVideoTrack')
    const audio = await input.getPrimaryAudioTrack().catch(() => null)

    const [codec, width, height, rotation, hdr, decodable, stats, duration] = await Promise.all([
      video.getCodec(),
      video.getDisplayWidth(),
      video.getDisplayHeight(),
      video.getRotation(),
      video.hasHighDynamicRange().catch(() => false),
      video.canDecode().catch(() => false),
      // con unos cientos de paquetes la estimación de cuadros por segundo y de tasa de bits ya es fiable
      video.computePacketStats(300).catch(() => null),
      input.getDurationFromMetadata().then((d) => d ?? input.computeDuration()),
    ])
    const audioCodec = audio ? simplifyAudio(await audio.getCodec()) ?? 'unknown' : null

    return {
      container,
      videoCodec: codec ?? 'unknown',
      audioCodec,
      width,
      height,
      rotation,
      fps: stats && Number.isFinite(stats.averagePacketRate) ? stats.averagePacketRate : 0,
      duration: Number.isFinite(duration) ? duration : 0,
      videoBitrate: stats && Number.isFinite(stats.averageBitrate) ? stats.averageBitrate : 0,
      hdr,
      decodable,
    }
  } catch (e) {
    if (e instanceof ProbeError) throw e
    throw new ProbeError('damaged')
  } finally {
    input.dispose()
  }
}

/** miniatura de un cuadro cercano al inicio, ya girada como se ve el video */
export async function thumbnail(file: File, width: number): Promise<Blob | null> {
  const input = new Input({ source: new BlobSource(file), formats: ALL_FORMATS })
  try {
    const video = await input.getPrimaryVideoTrack()
    if (!video || !(await video.canDecode())) return null
    const sink = new CanvasSink(video, { width, fit: 'contain' })
    // el primer cuadro suele ser negro o estar desenfocado, por eso se toma uno a un segundo del inicio
    const start = await video.getFirstTimestamp()
    const duration = await video.computeDuration()
    const at = start + Math.min(1, duration / 3)
    const wrapped = await sink.getCanvas(at)
    if (!wrapped) return null
    const canvas = wrapped.canvas
    if (canvas instanceof OffscreenCanvas) return await canvas.convertToBlob({ type: 'image/webp', quality: 0.72 })
    return await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/webp', 0.72))
  } catch {
    return null
  } finally {
    input.dispose()
  }
}
