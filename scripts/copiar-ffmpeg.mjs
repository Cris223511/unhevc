// copia el núcleo de ffmpeg.wasm a public/ffmpeg para servirlo desde el propio sitio, sin depender de una CDN.
// corre antes de dev y de build, y la carpeta copiada no se sube al repositorio porque pesa unos 60 MB.

import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const copies = {
  mt: ['core-mt', ['ffmpeg-core.js', 'ffmpeg-core.wasm', 'ffmpeg-core.worker.js']],
  st: ['core', ['ffmpeg-core.js', 'ffmpeg-core.wasm']],
}

for (const [dest, [pkg, files]] of Object.entries(copies)) {
  const to = join(root, 'public', 'ffmpeg', dest)
  mkdirSync(to, { recursive: true })
  for (const f of files) copyFileSync(join(root, 'node_modules', '@ffmpeg', pkg, 'dist', 'esm', f), join(to, f))
}
console.log('núcleo de ffmpeg copiado a public/ffmpeg')
