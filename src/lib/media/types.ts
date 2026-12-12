import type { Container } from './signature'

/** lo que se sabe de un video después de leer su cabecera, sin decodificar ni un cuadro */
export interface MediaInfo {
  container: Container
  /** códec de la imagen, o null si el archivo no tiene pista de video */
  videoCodec: string | null
  /** códec del sonido, o null si el video es mudo */
  audioCodec: string | null
  /** ancho y alto tal como se ve el video, ya girado */
  width: number
  height: number
  /** grados que el reproductor gira la imagen al mostrarla, como en los videos grabados en vertical */
  rotation: number
  fps: number
  /** segundos */
  duration: number
  /** bits por segundo de la pista de video, 0 si no se pudo calcular */
  videoBitrate: number
  /** imagen en alto rango dinámico (HDR10, HLG o Dolby Vision) */
  hdr: boolean
  /** el navegador puede decodificar esta imagen con WebCodecs */
  decodable: boolean
}

/** qué hay que hacer con un video para que Windows lo abra */
export type Action = 'none' | 'remux' | 'transcode'

/** el motor rápido usa WebCodecs y la tarjeta gráfica, y el de respaldo es ffmpeg compilado a WebAssembly */
export type Engine = 'fast' | 'ffmpeg'

/** nivel de calidad de la conversión */
export type QualityLevel = 'same' | 'light' | 'max'

/** avisos que acompañan al resultado para explicar en qué se diferencia del original */
export type Note = 'remux' | 'hdr' | 'downscaled' | 'audio' | 'fallback'

export interface Plan {
  action: Action
  engine: Engine
  /** bits por segundo que se piden al codificador de H.264 */
  videoBitrate: number
  audio: 'copy' | 'aac' | 'none'
  /** tamaño final cuando el original supera lo que admite H.264 */
  scaleTo?: { width: number; height: number }
  notes: Note[]
}
