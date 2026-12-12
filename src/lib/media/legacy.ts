// lectura mínima de las cabeceras de AVI y FLV, que mediabunny no abre. basta con saber el códec, el tamaño
// y la duración para mostrarlos en la lista y decidir si el video se copia tal cual o se convierte.

import type { MediaInfo } from './types'

const u32 = (b: Uint8Array, at: number) => (b[at] | (b[at + 1] << 8) | (b[at + 2] << 16) | (b[at + 3] << 24)) >>> 0
const u16 = (b: Uint8Array, at: number) => b[at] | (b[at + 1] << 8)
const ascii = (b: Uint8Array, at: number, len: number) => String.fromCharCode(...b.subarray(at, at + len))

/** códigos de cuatro letras de un AVI llevados a los nombres de códec que usa el resto de la aplicación */
export function aviVideoCodec(fourcc: string): string {
  const f = fourcc.trim().toUpperCase()
  if (['H264', 'X264', 'AVC1', 'DAVC'].includes(f)) return 'avc'
  if (['HEVC', 'H265', 'X265', 'HVC1', 'HEV1'].includes(f)) return 'hevc'
  if (['XVID', 'DIVX', 'DX50', 'FMP4', 'MP4V', 'DIV3', 'MP42', 'MP43'].includes(f)) return 'mpeg4'
  if (['MJPG', 'AVRN', 'LJPG'].includes(f)) return 'mjpeg'
  if (['MPG2', 'MPEG', 'MPG1'].includes(f)) return 'mpeg2'
  if (f === 'VP90') return 'vp9'
  if (f === 'AV01') return 'av1'
  if (f.startsWith('WMV') || f === 'WVC1') return 'wmv'
  return f.toLowerCase() || 'unknown'
}

/** etiquetas de formato de audio de los AVI, que siguen la numeración de Windows */
export function aviAudioCodec(tag: number): string {
  switch (tag) {
    case 0x0001:
      return 'pcm'
    case 0x0055:
      return 'mp3'
    case 0x0050:
      return 'mp2'
    case 0x00ff:
    case 0x1600:
    case 0x706d:
      return 'aac'
    case 0x2000:
      return 'ac3'
    case 0x2001:
      return 'dts'
    default:
      return 'unknown'
  }
}

/** recorre las listas de la cabecera de un AVI y devuelve lo que pudo reconocer */
export function parseAvi(b: Uint8Array): Partial<MediaInfo> {
  const info: Partial<MediaInfo> = {}
  let microPerFrame = 0
  let frames = 0
  let current: 'vids' | 'auds' | null = null
  // la cabecera cabe casi siempre en los primeros kilobytes, así que basta con buscar las marcas en orden
  for (let i = 12; i < b.length - 8; i++) {
    const id = ascii(b, i, 4)
    if (id === 'avih') {
      microPerFrame = u32(b, i + 8)
      frames = u32(b, i + 24)
      info.width = u32(b, i + 40)
      info.height = u32(b, i + 44)
    } else if (id === 'strh') {
      const type = ascii(b, i + 8, 4)
      current = type === 'vids' ? 'vids' : type === 'auds' ? 'auds' : null
      if (current === 'vids' && !info.videoCodec) info.videoCodec = aviVideoCodec(ascii(b, i + 12, 4))
    } else if (id === 'strf' && current === 'auds' && !info.audioCodec) {
      info.audioCodec = aviAudioCodec(u16(b, i + 8))
    } else if (id === 'movi') {
      break
    }
  }
  // algunos programas dejan estos dos campos en cero o con valores imposibles, y entonces es mejor no mostrarlos
  const fps = microPerFrame > 0 ? 1_000_000 / microPerFrame : 0
  if (fps >= 1 && fps <= 240 && frames > 0) {
    info.fps = fps
    info.duration = frames / fps
  }
  return info
}

const FLV_VIDEO: Record<number, string> = { 2: 'h263', 3: 'screen', 4: 'vp6', 5: 'vp6', 7: 'avc', 12: 'hevc' }
const FLV_AUDIO: Record<number, string> = { 2: 'mp3', 10: 'aac', 11: 'speex', 14: 'mp3', 0: 'pcm', 3: 'pcm' }

/** en un FLV el códec viaja en el primer byte de cada etiqueta de audio o de video */
export function parseFlv(b: Uint8Array): Partial<MediaInfo> {
  const info: Partial<MediaInfo> = {}
  let at = u32BE(b, 5) + 4
  while (at + 12 < b.length && (!info.videoCodec || !info.audioCodec)) {
    const type = b[at]
    const size = (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]
    const first = b[at + 11]
    if (type === 9 && !info.videoCodec) {
      // las variantes nuevas del formato marcan el códec con un código de cuatro letras
      if (first & 0x80) {
        const fourcc = ascii(b, at + 12, 4)
        info.videoCodec = fourcc === 'hvc1' ? 'hevc' : fourcc === 'av01' ? 'av1' : fourcc === 'vp09' ? 'vp9' : 'unknown'
      } else info.videoCodec = FLV_VIDEO[first & 0x0f] ?? 'unknown'
    } else if (type === 8 && !info.audioCodec) {
      info.audioCodec = FLV_AUDIO[first >> 4] ?? 'unknown'
    }
    at += 11 + size + 4
  }
  return info
}

function u32BE(b: Uint8Array, at: number) {
  return ((b[at] << 24) | (b[at + 1] << 16) | (b[at + 2] << 8) | b[at + 3]) >>> 0
}
