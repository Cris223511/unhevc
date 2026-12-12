import { describe, expect, it } from 'vitest'
import { sniffContainer } from '../src/lib/media/signature'

const bytes = (...parts: (string | number[])[]) => {
  const out: number[] = []
  for (const p of parts) out.push(...(typeof p === 'string' ? Array.from(p, (c) => c.charCodeAt(0)) : p))
  while (out.length < 64) out.push(0)
  return new Uint8Array(out)
}

describe('firma del contenedor', () => {
  it('distingue MP4, MOV y 3GP por la marca de la caja ftyp', () => {
    expect(sniffContainer(bytes([0, 0, 0, 0x20], 'ftypisom'))).toBe('mp4')
    expect(sniffContainer(bytes([0, 0, 0, 0x20], 'ftypqt  '))).toBe('mov')
    expect(sniffContainer(bytes([0, 0, 0, 0x20], 'ftyp3gp5'))).toBe('3gp')
  })

  it('reconoce los QuickTime antiguos que empiezan sin ftyp', () => {
    expect(sniffContainer(bytes([0, 0, 0, 8], 'wide'))).toBe('mov')
  })

  it('separa WebM de Matroska por el tipo de documento', () => {
    expect(sniffContainer(bytes([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x82, 0x84], 'webm'))).toBe('webm')
    expect(sniffContainer(bytes([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x82, 0x88], 'matroska'))).toBe('mkv')
  })

  it('reconoce AVI, WMV, FLV, MPEG y Ogg', () => {
    expect(sniffContainer(bytes('RIFF', [1, 2, 3, 4], 'AVI LIST'))).toBe('avi')
    expect(sniffContainer(bytes([0x30, 0x26, 0xb2, 0x75, 0x8e, 0x66, 0xcf, 0x11]))).toBe('wmv')
    expect(sniffContainer(bytes('FLV', [1, 5]))).toBe('flv')
    expect(sniffContainer(bytes([0, 0, 1, 0xba]))).toBe('mpeg')
    expect(sniffContainer(bytes('OggS'))).toBe('ogg')
  })

  it('reconoce los flujos de transporte de 188 y de 192 bytes', () => {
    const ts = new Uint8Array(800)
    for (let i = 0; i < 4; i++) ts[i * 188] = 0x47
    expect(sniffContainer(ts)).toBe('ts')
    const mts = new Uint8Array(800)
    for (let i = 0; i < 4; i++) mts[4 + i * 192] = 0x47
    expect(sniffContainer(mts)).toBe('m2ts')
  })

  it('rechaza lo que no es video aunque tenga extensión de video', () => {
    expect(sniffContainer(bytes([0xff, 0xd8, 0xff, 0xe0], 'JFIF'))).toBeNull()
    expect(sniffContainer(bytes('RIFF', [1, 2, 3, 4], 'WAVEfmt '))).toBeNull()
    expect(sniffContainer(bytes('esto no es un video'))).toBeNull()
    expect(sniffContainer(new Uint8Array(4))).toBeNull()
  })
})
