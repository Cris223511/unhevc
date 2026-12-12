// decide qué hacer con cada video. no toca archivos ni el navegador, así que se prueba con vitest.

import { FAST_CONTAINERS, type Container } from './signature'
import type { MediaInfo, Note, Plan, QualityLevel } from './types'

/** contenedores que Windows reproduce sin instalar nada cuando llevan H.264 dentro */
const MP4_FAMILY: ReadonlySet<Container> = new Set(['mp4', 'mov', '3gp'])

/** sonido que cabe en un MP4 y que Windows reproduce de serie */
const FRIENDLY_AUDIO = new Set(['aac', 'mp3'])

/**
 * cuántos bits necesita H.264 por cada bit del códec original para conservar la misma calidad. HEVC y AV1
 * comprimen bastante mejor, así que su equivalente en H.264 pesa más; con los códecs antiguos pasa al revés.
 */
const EFFICIENCY: Record<string, number> = {
  hevc: 1.6,
  av1: 1.9,
  vp9: 1.5,
  vp8: 1.05,
  avc: 1,
  mpeg4: 0.85,
  h263: 0.8,
  vp6: 0.85,
  wmv: 0.85,
  mpeg2: 0.7,
  mjpeg: 0.3,
  prores: 0.12,
}

/** multiplicador de cada nivel de calidad sobre la tasa equivalente */
const LEVEL: Record<QualityLevel, number> = { light: 0.75, same: 1, max: 1.35 }

/** límites en bits por píxel y por cuadro, para que ni un original pobre ni uno exagerado den un resultado absurdo */
const MIN_BPP: Record<QualityLevel, number> = { light: 0.045, same: 0.06, max: 0.09 }
const MAX_BPP = 0.3
/** techo absoluto, por encima del cual ningún reproductor común gana nada */
const MAX_BITRATE = 80_000_000

/** lado más largo que admiten los codificadores de H.264 por hardware */
export const MAX_H264_SIDE = 4096

export function isFriendlyAudio(codec: string | null): boolean {
  return codec === null || FRIENDLY_AUDIO.has(codec)
}

/** qué hay que hacerle al video para que Windows lo abra: nada, cambiar solo el envase o convertir la imagen */
export function decideAction(info: Pick<MediaInfo, 'container' | 'videoCodec' | 'audioCodec'>) {
  if (info.videoCodec === 'avc') {
    if (MP4_FAMILY.has(info.container) && isFriendlyAudio(info.audioCodec)) return 'none' as const
    return 'remux' as const
  }
  return 'transcode' as const
}

/** tasa de bits de H.264 que conserva la calidad del original sin inflar el archivo */
export function targetBitrate(info: Pick<MediaInfo, 'videoCodec' | 'videoBitrate' | 'width' | 'height' | 'fps'>, level: QualityLevel): number {
  const fps = info.fps > 0 ? Math.min(info.fps, 120) : 30
  const pixelsPerSecond = Math.max(1, info.width * info.height * fps)
  const floor = pixelsPerSecond * MIN_BPP[level]
  const ceiling = Math.min(pixelsPerSecond * MAX_BPP, MAX_BITRATE)
  // sin tasa conocida se usa un valor medio por píxel, que para 1080p a 30 cuadros ronda los 7 Mb/s
  const wanted = info.videoBitrate > 0
    ? info.videoBitrate * (EFFICIENCY[info.videoCodec ?? ''] ?? 1) * LEVEL[level]
    : pixelsPerSecond * 0.12 * LEVEL[level]
  return Math.round(Math.min(ceiling, Math.max(floor, wanted)))
}

/** si el video es más grande de lo que admite H.264, el tamaño al que se reduce conservando la proporción */
export function fitForH264(width: number, height: number): { width: number; height: number } | undefined {
  const longest = Math.max(width, height)
  if (longest <= MAX_H264_SIDE) return undefined
  // se baja a 4K, con lados pares porque los codificadores no aceptan impares
  const scale = 3840 / longest
  const even = (n: number) => Math.max(2, Math.round((n * scale) / 2) * 2)
  return { width: even(width), height: even(height) }
}

export function makePlan(info: MediaInfo, level: QualityLevel): Plan {
  const action = decideAction(info)
  const notes: Note[] = []
  const audio = info.audioCodec === null ? 'none' : FRIENDLY_AUDIO.has(info.audioCodec) ? 'copy' : 'aac'
  if (audio === 'aac') notes.push('audio')

  // el motor rápido necesita poder leer el contenedor y, si hay que convertir, también decodificar la imagen
  const fastOk = FAST_CONTAINERS.has(info.container) && (action !== 'transcode' || info.decodable)
  const engine = fastOk ? 'fast' : 'ffmpeg'
  if (engine === 'ffmpeg') notes.push('fallback')

  if (action === 'remux') notes.push('remux')
  const scaleTo = action === 'transcode' ? fitForH264(info.width, info.height) : undefined
  if (scaleTo) notes.push('downscaled')
  if (action === 'transcode' && info.hdr) notes.push('hdr')

  const size = scaleTo ?? { width: info.width, height: info.height }
  return {
    action,
    engine,
    videoBitrate: targetBitrate({ ...info, ...size }, level),
    audio,
    scaleTo,
    notes,
  }
}

/** nombre del archivo convertido, con la extensión .mp4 y sin la del original */
export function baseName(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(0, dot) : name
}

/**
 * nombre libre para guardar el resultado. primero se intenta el mismo nombre del original con .mp4, y si ya
 * existe uno así (por ejemplo, porque se guarda en la carpeta de los originales) se añade _h264, de modo que
 * nunca se reemplaza ningún archivo.
 */
export function uniqueName(original: string, taken: (name: string) => boolean): string {
  const base = baseName(original)
  const candidates = [`${base}.mp4`, `${base}_h264.mp4`]
  for (const c of candidates) if (!taken(c)) return c
  for (let i = 2; ; i++) {
    const c = `${base}_h264 (${i}).mp4`
    if (!taken(c)) return c
  }
}

const CODEC_LABEL: Record<string, string> = {
  hevc: 'HEVC',
  avc: 'H.264',
  vp9: 'VP9',
  vp8: 'VP8',
  av1: 'AV1',
  mpeg4: 'MPEG-4',
  mpeg2: 'MPEG-2',
  wmv: 'WMV',
  mjpeg: 'MJPEG',
  prores: 'ProRes',
  h263: 'H.263',
  vp6: 'VP6',
}

export function codecLabel(codec: string | null): string {
  if (!codec) return '?'
  return CODEC_LABEL[codec] ?? codec.toUpperCase()
}

export function containerLabel(c: Container): string {
  return c === 'm2ts' ? 'MTS' : c.toUpperCase()
}

/** peso aproximado del resultado, para que cada fila diga cuánto va a ocupar antes de convertir */
export function estimateSize(info: Pick<MediaInfo, 'duration'>, plan: Plan, originalSize: number): number {
  if (plan.action === 'none') return originalSize
  if (plan.action === 'remux') return originalSize
  // el sonido copiado suele rondar los 128 a 256 kb/s, y el convertido a AAC va a 192 kb/s
  const audio = plan.audio === 'none' ? 0 : 192_000
  // el contenedor MP4 añade alrededor de un 1 % entre índices y cabeceras
  return Math.round(((plan.videoBitrate + audio) * info.duration) / 8 * 1.01)
}
