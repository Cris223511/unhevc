import { describe, expect, it } from 'vitest'
import { decideAction, fitForH264, makePlan, targetBitrate, uniqueName } from '../src/lib/media/plan'
import type { MediaInfo } from '../src/lib/media/types'

const phone: MediaInfo = {
  container: 'mp4',
  videoCodec: 'hevc',
  audioCodec: 'aac',
  width: 1920,
  height: 1080,
  rotation: 0,
  fps: 30,
  duration: 7.5,
  videoBitrate: 10_000_000,
  hdr: false,
  decodable: true,
}

describe('qué hacer con cada video', () => {
  it('convierte el HEVC del celular con el motor rápido y copia el audio', () => {
    const plan = makePlan(phone, 'same')
    expect(plan.action).toBe('transcode')
    expect(plan.engine).toBe('fast')
    expect(plan.audio).toBe('copy')
    expect(plan.notes).toEqual([])
  })

  it('no toca un MP4 que ya está en H.264 con AAC', () => {
    expect(decideAction({ container: 'mp4', videoCodec: 'avc', audioCodec: 'aac' })).toBe('none')
    expect(decideAction({ container: 'mov', videoCodec: 'avc', audioCodec: null })).toBe('none')
  })

  it('solo cambia el envase cuando la imagen ya es H.264', () => {
    expect(decideAction({ container: 'mkv', videoCodec: 'avc', audioCodec: 'aac' })).toBe('remux')
    expect(decideAction({ container: 'mp4', videoCodec: 'avc', audioCodec: 'opus' })).toBe('remux')
    const plan = makePlan({ ...phone, container: 'mkv', videoCodec: 'avc', audioCodec: 'opus' }, 'same')
    expect(plan.notes).toContain('remux')
    expect(plan.audio).toBe('aac')
  })

  it('pasa a ffmpeg lo que el navegador no puede leer o decodificar', () => {
    expect(makePlan({ ...phone, container: 'avi', videoCodec: 'mpeg4' }, 'same').engine).toBe('ffmpeg')
    expect(makePlan({ ...phone, decodable: false }, 'same').engine).toBe('ffmpeg')
    // copiar H.264 de un MKV no necesita decodificar nada, así que sigue en el motor rápido
    expect(makePlan({ ...phone, container: 'mkv', videoCodec: 'avc', decodable: false }, 'same').engine).toBe('fast')
  })

  it('avisa del HDR y de la reducción cuando el video supera lo que admite H.264', () => {
    const plan = makePlan({ ...phone, width: 7680, height: 4320, hdr: true }, 'same')
    expect(plan.scaleTo).toEqual({ width: 3840, height: 2160 })
    expect(plan.notes).toEqual(expect.arrayContaining(['downscaled', 'hdr']))
  })
})

describe('tasa de bits', () => {
  it('da a H.264 más bits que al HEVC original para conservar la calidad', () => {
    const bitrate = targetBitrate(phone, 'same')
    expect(bitrate).toBeGreaterThan(phone.videoBitrate)
    expect(bitrate).toBe(16_000_000)
  })

  it('ordena los niveles de menor a mayor peso', () => {
    const light = targetBitrate(phone, 'light')
    const same = targetBitrate(phone, 'same')
    const max = targetBitrate(phone, 'max')
    expect(light).toBeLessThan(same)
    expect(same).toBeLessThan(max)
  })

  it('no baja de un mínimo razonable aunque el original tenga muy pocos bits', () => {
    const poor = targetBitrate({ ...phone, videoBitrate: 300_000 }, 'same')
    expect(poor).toBeGreaterThanOrEqual(1920 * 1080 * 30 * 0.06)
  })

  it('usa un valor medio cuando no se conoce la tasa del original', () => {
    expect(targetBitrate({ ...phone, videoBitrate: 0 }, 'same')).toBeGreaterThan(5_000_000)
  })
})

describe('tamaño máximo de H.264', () => {
  it('deja intacto el 4K y reduce el 8K conservando la proporción y lados pares', () => {
    expect(fitForH264(3840, 2160)).toBeUndefined()
    expect(fitForH264(7680, 4320)).toEqual({ width: 3840, height: 2160 })
    expect(fitForH264(4320, 7680)).toEqual({ width: 2160, height: 3840 })
    const odd = fitForH264(5000, 2813)!
    expect(odd.width % 2).toBe(0)
    expect(odd.height % 2).toBe(0)
  })
})

describe('nombres de salida', () => {
  it('conserva el nombre del original con la extensión .mp4', () => {
    expect(uniqueName('20261115_220805.MOV', () => false)).toBe('20261115_220805.mp4')
    expect(uniqueName('viaje.avi', () => false)).toBe('viaje.mp4')
  })

  it('nunca reemplaza un archivo que ya existe', () => {
    const taken = new Set(['clip.mp4', 'clip_h264.mp4', 'clip_h264 (2).mp4'])
    expect(uniqueName('clip.mp4', (n) => taken.has(n))).toBe('clip_h264 (3).mp4')
  })
})
