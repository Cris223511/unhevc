// motor rápido. mediabunny lee el contenedor por partes, WebCodecs decodifica el HEVC y codifica el H.264 con
// la tarjeta gráfica, y el resultado se escribe en el disco a medida que sale. el archivo nunca está entero en
// memoria, por eso da igual que pese 50 MB o 8 GB.

import {
  ALL_FORMATS,
  BlobSource,
  BufferTarget,
  canEncodeAudio,
  canEncodeVideo,
  Conversion,
  ConversionCanceledError,
  Input,
  Mp4OutputFormat,
  Output,
  Quality,
  StreamTarget,
  type ConversionVideoOptions,
} from 'mediabunny'
import type { MediaInfo, Plan } from './types'

/** el navegador no puede hacer este trabajo con WebCodecs y conviene pasarlo al motor de respaldo */
export class NeedsFallback extends Error {}

export interface FastResult {
  size: number
  /** solo cuando no hay dónde escribir en disco y el resultado queda en memoria */
  buffer?: ArrayBuffer
}

/**
 * busca una configuración de H.264 que el equipo acepte. primero se intenta con la tarjeta gráfica y, si no,
 * con el codificador por software del navegador, que es más lento pero admite casi cualquier tamaño.
 */
async function pickEncoder(width: number, height: number, bitrate: number, fps: number) {
  const quality = new Quality({ bitrate, bitrateMode: 'variable' })
  for (const hardwareAcceleration of ['no-preference', 'prefer-software'] as const) {
    const ok = await canEncodeVideo('avc', { width, height, quality, frameRate: fps || undefined, hardwareAcceleration }).catch(() => false)
    if (ok) return { quality, hardwareAcceleration }
  }
  return null
}

/**
 * un video HDR pasado a H.264 tal cual queda con la etiqueta de color HDR en 8 bits, y Windows lo muestra
 * lavado y gris. al dibujar cada cuadro en un lienzo normal, el navegador aplica su propio paso de HDR a SDR,
 * el mismo que usa al reproducir esos videos en una pantalla común, y el resultado sale en colores estándar.
 * el giro se aplica sobre la imagen, porque el lienzo ya no conserva la orientación como dato aparte.
 */
function toneMapped(width: number, height: number): Partial<ConversionVideoOptions> {
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d', { colorSpace: 'srgb', alpha: false })!
  return {
    allowTransformationMetadata: false,
    processedWidth: width,
    processedHeight: height,
    process: (sample) => {
      sample.drawWithFit(ctx, { fit: 'contain' })
      return canvas
    },
  }
}

export async function convertFast(
  file: File,
  info: MediaInfo,
  plan: Plan,
  handle: FileSystemFileHandle | null,
  onProgress: (fraction: number, seconds: number) => void,
  signal: AbortSignal,
): Promise<FastResult> {
  let video: ConversionVideoOptions = {}
  if (plan.action === 'transcode') {
    // el codificador recibe los cuadros sin girar, así que en los videos verticales ancho y alto van al revés
    const target = plan.scaleTo ?? { width: info.width, height: info.height }
    const turned = info.rotation === 90 || info.rotation === 270
    const coded = turned ? { width: target.height, height: target.width } : target
    const encoder = await pickEncoder(coded.width, coded.height, plan.videoBitrate, info.fps)
    if (!encoder) throw new NeedsFallback('h264')
    video = {
      codec: 'avc',
      forceTranscode: true,
      quality: encoder.quality,
      hardwareAcceleration: encoder.hardwareAcceleration,
      // un cuadro completo cada dos segundos hace que adelantar y retroceder en el reproductor sea inmediato
      keyFrameInterval: 2,
      ...(plan.scaleTo ? { width: plan.scaleTo.width, height: plan.scaleTo.height, fit: 'contain' as const } : {}),
      ...(info.hdr ? toneMapped(target.width, target.height) : {}),
    }
  }

  if (plan.audio === 'aac' && !(await canEncodeAudio('aac').catch(() => false))) throw new NeedsFallback('aac')

  const input = new Input({ source: new BlobSource(file, { maxCacheSize: 32 * 1024 * 1024 }), formats: ALL_FORMATS })
  const writable = handle ? await handle.createWritable() : null
  const target = writable ? new StreamTarget(writable, { chunked: true, chunkSize: 8 * 1024 * 1024 }) : new BufferTarget()
  // sin fast start el índice va al final y el archivo se escribe de corrido, sin guardar nada en memoria
  const output = new Output({ format: new Mp4OutputFormat({ fastStart: false }), target })

  let conversion: Conversion | null = null
  const abort = () => void conversion?.cancel()
  signal.addEventListener('abort', abort)
  try {
    conversion = await Conversion.init({
      input,
      output,
      tracks: 'primary',
      showWarnings: false,
      video,
      // el sonido en AAC o MP3 se copia tal cual, bit por bit, y el resto pasa a AAC
      audio: plan.audio === 'aac' ? { codec: 'aac', forceTranscode: true, quality: new Quality({ bitrate: 192_000 }) } : {},
      // la fecha de grabación del original se conserva, que es la que Windows muestra como «Medio creado»
      tags: (tags) => ({ ...tags, creationTime: tags.creationTime ?? new Date(file.lastModified) }),
    })
    if (!conversion.isValid || conversion.discardedTracks.some((d) => d.track.type === 'video')) {
      throw new NeedsFallback('invalid')
    }
    conversion.onProgress = onProgress
    if (signal.aborted) throw new ConversionCanceledError()
    await conversion.execute()
    const size = writable ? (await handle!.getFile()).size : (target as BufferTarget).buffer!.byteLength
    return { size, buffer: writable ? undefined : (target as BufferTarget).buffer! }
  } catch (e) {
    // si la conversión no terminó, el archivo a medio escribir se descarta sin tocar lo que ya había en disco
    await writable?.abort().catch(() => undefined)
    throw e
  } finally {
    signal.removeEventListener('abort', abort)
    input.dispose()
  }
}
