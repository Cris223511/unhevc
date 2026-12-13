import { describe, expect, it } from 'vitest'
import { oldestFirst } from '../src/lib/intake'

const video = (name: string, lastModified: number, folder = '') => ({ file: new File([], name, { lastModified }), folder })

describe('orden de la lista', () => {
  it('acomoda la tanda del video más antiguo al más reciente aunque el navegador la entregue revuelta', () => {
    const llegada = [video('c.mp4', 300), video('a.mp4', 100), video('b.mp4', 200)]
    expect(oldestFirst(llegada).map((i) => i.file.name)).toEqual(['a.mp4', 'b.mp4', 'c.mp4'])
  })

  it('con la misma fecha manda el nombre y compara los números como números', () => {
    const llegada = [video('VID_10.mp4', 5), video('VID_2.mp4', 5), video('VID_1.mp4', 5)]
    expect(oldestFirst(llegada).map((i) => i.file.name)).toEqual(['VID_1.mp4', 'VID_2.mp4', 'VID_10.mp4'])
  })
})
