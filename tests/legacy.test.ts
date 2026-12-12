import { describe, expect, it } from 'vitest'
import { aviAudioCodec, aviVideoCodec, parseAvi, parseFlv } from '../src/lib/media/legacy'
import { buildArgs, parseStreams, parseTime } from '../src/lib/media/convertFfmpeg'
import type { Plan } from '../src/lib/media/types'

/** arma una cabecera de AVI mínima con las listas que lee el analizador */
function fakeAvi(fourcc: string, audioTag: number) {
  const b = new Uint8Array(512)
  const put = (at: number, s: string) => s.split('').forEach((c, i) => (b[at + i] = c.charCodeAt(0)))
  const u32 = (at: number, v: number) => new DataView(b.buffer).setUint32(at, v, true)
  const u16 = (at: number, v: number) => new DataView(b.buffer).setUint16(at, v, true)
  put(0, 'RIFF')
  put(8, 'AVI ')
  put(24, 'avih')
  u32(32, 33_333)
  u32(48, 120)
  u32(64, 1280)
  u32(68, 720)
  put(120, 'strh')
  put(128, 'vids')
  put(132, fourcc)
  put(200, 'strh')
  put(208, 'auds')
  put(260, 'strf')
  u16(268, audioTag)
  put(400, 'movi')
  return b
}

describe('cabeceras de AVI', () => {
  it('lee códec, tamaño y duración', () => {
    const info = parseAvi(fakeAvi('XVID', 0x55))
    expect(info.videoCodec).toBe('mpeg4')
    expect(info.audioCodec).toBe('mp3')
    expect(info.width).toBe(1280)
    expect(info.height).toBe(720)
    expect(info.duration).toBeCloseTo(4, 1)
  })

  it('traduce los códigos de cuatro letras más comunes', () => {
    expect(aviVideoCodec('H264')).toBe('avc')
    expect(aviVideoCodec('hev1')).toBe('hevc')
    expect(aviVideoCodec('DIVX')).toBe('mpeg4')
    expect(aviVideoCodec('MJPG')).toBe('mjpeg')
    expect(aviAudioCodec(0x2000)).toBe('ac3')
    expect(aviAudioCodec(0x00ff)).toBe('aac')
  })
})

describe('cabeceras de FLV', () => {
  it('lee el códec de la primera etiqueta de video y de audio', () => {
    const b = new Uint8Array(64)
    b.set([0x46, 0x4c, 0x56, 1, 5, 0, 0, 0, 9])
    // etiqueta de audio AAC de un byte, seguida de una de video H.264
    let at = 13
    b.set([8, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0xaf], at)
    at += 11 + 1 + 4
    b.set([9, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0x17], at)
    expect(parseFlv(b)).toEqual({ audioCodec: 'aac', videoCodec: 'avc' })
  })
})

describe('registro de ffmpeg', () => {
  const log = [
    'Input #0, avi, from \'/entrada/viejo.avi\':',
    '  Duration: 00:01:04.50, start: 0.000000, bitrate: 9200 kb/s',
    '  Stream #0:0: Video: mpeg4 (Advanced Simple Profile) (XVID / 0x44495658), yuv420p, 1920x1080',
    '  Stream #0:1: Audio: mp3 (U[0][0][0] / 0x0055), 48000 Hz, stereo, fltp, 192 kb/s',
  ].join('\n')

  it('describe las pistas y la duración', () => {
    expect(parseStreams(log)).toEqual({ video: 'mpeg4', audio: 'mp3', duration: 64.5 })
  })

  it('lee el avance de la línea de estado', () => {
    expect(parseTime('frame=  240 fps= 31 q=26.0 size=    2048KiB time=00:00:08.00 bitrate=2097.2kbits/s speed=1.02x')).toBe(8)
    expect(parseTime('Press [q] to stop')).toBeNull()
  })

  it('copia el H.264 y el AAC, y convierte lo demás', () => {
    const plan: Plan = { action: 'transcode', engine: 'ffmpeg', videoBitrate: 0, audio: 'copy', notes: [] }
    const copy = buildArgs('in', 'out', { video: 'h264', audio: 'aac' }, plan, 'same')
    expect(copy).toEqual(expect.arrayContaining(['-c:v', 'copy', '-c:a', 'copy']))
    const convert = buildArgs('in', 'out', { video: 'hevc', audio: 'wmav2' }, plan, 'same')
    expect(convert).toEqual(expect.arrayContaining(['libx264', '-crf', '20', 'aac']))
    expect(buildArgs('in', 'out', { video: 'hevc', audio: null }, plan, 'same')).toContain('-an')
  })
})
