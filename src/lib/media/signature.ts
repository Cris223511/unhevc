// reconoce el contenedor de un archivo por sus primeros bytes y no por la extensión, que puede estar
// cambiada o faltar. lo que no coincide con ninguna firma de video se descarta antes de tocarlo.

export type Container = 'mp4' | 'mov' | '3gp' | 'mkv' | 'webm' | 'avi' | 'ts' | 'm2ts' | 'mpeg' | 'wmv' | 'flv' | 'ogg' | 'rm'

/** bytes que hace falta leer del inicio para reconocer cualquiera de los contenedores */
export const SNIFF_BYTES = 4096

const ascii = (b: Uint8Array, at: number, len: number) => String.fromCharCode(...b.subarray(at, at + len))

const ASF_GUID = [0x30, 0x26, 0xb2, 0x75, 0x8e, 0x66, 0xcf, 0x11]

/** marcas de un MP4 que en realidad identifican a un archivo de QuickTime o de teléfonos 3GP */
function isobmffKind(brand: string): Container {
  if (brand === 'qt  ') return 'mov'
  if (brand.startsWith('3g')) return '3gp'
  return 'mp4'
}

/** cada cuántos bytes se repite el byte de sincronía 0x47 en un flujo de transporte, o null si no lo es */
function transportPacket(b: Uint8Array): 188 | 192 | null {
  const repeats = (offset: number, size: number) => {
    for (let i = 0; i < 4; i++) {
      const at = offset + i * size
      if (at >= b.length || b[at] !== 0x47) return false
    }
    return true
  }
  if (repeats(0, 188)) return 188
  // los .mts de las videocámaras anteponen 4 bytes de tiempo a cada paquete
  if (repeats(4, 192)) return 192
  return null
}

export function sniffContainer(b: Uint8Array): Container | null {
  if (b.length < 12) return null

  if (ascii(b, 4, 4) === 'ftyp') return isobmffKind(ascii(b, 8, 4))
  // los QuickTime antiguos empiezan directamente con sus cajas, sin la de tipo de archivo
  if (['moov', 'mdat', 'wide', 'free', 'skip', 'pnot'].includes(ascii(b, 4, 4))) return 'mov'

  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) {
    // el tipo de documento dice si el matroska es un webm, y aparece en la cabecera ebml del principio
    return ascii(b, 0, Math.min(b.length, 64)).includes('webm') ? 'webm' : 'mkv'
  }

  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'AVI ') return 'avi'
  if (ASF_GUID.every((v, i) => b[i] === v)) return 'wmv'
  if (ascii(b, 0, 3) === 'FLV' && b[3] === 0x01) return 'flv'
  if (b[0] === 0 && b[1] === 0 && b[2] === 1 && b[3] === 0xba) return 'mpeg'
  if (ascii(b, 0, 4) === 'OggS') return 'ogg'
  if (ascii(b, 0, 4) === '.RMF') return 'rm'

  const packet = transportPacket(b)
  if (packet === 188) return 'ts'
  if (packet === 192) return 'm2ts'

  return null
}

/** contenedores que mediabunny sabe leer, y por eso pueden ir por el motor rápido */
export const FAST_CONTAINERS: ReadonlySet<Container> = new Set(['mp4', 'mov', '3gp', 'mkv', 'webm', 'ts', 'ogg'])

/** extensiones que el selector de archivos ofrece por defecto. la firma decide después si de verdad es un video */
export const VIDEO_EXTENSIONS = [
  'mp4', 'm4v', 'mov', 'qt', '3gp', '3g2', 'mkv', 'webm', 'avi', 'divx', 'ts', 'mts', 'm2ts', 'm2t',
  'mpg', 'mpeg', 'vob', 'wmv', 'asf', 'flv', 'f4v', 'ogv', 'rm', 'rmvb',
]
