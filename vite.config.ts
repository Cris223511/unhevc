import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import pkg from './package.json' with { type: 'json' }

// las cabeceras COOP y COEP aíslan la página, y solo así el navegador entrega SharedArrayBuffer, que la versión
// multihilo de ffmpeg.wasm necesita para el modo de respaldo. en producción las pone vercel.json
const isolation = {
  'Cross-Origin-Opener-Policy': 'same-origin',
  'Cross-Origin-Embedder-Policy': 'require-corp',
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // la versión del paquete llega al código para mostrarla en el pie de página
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  // ffmpeg.wasm arma su worker con import.meta.url, y si vite lo empaqueta por adelantado esa ruta deja de
  // apuntar a su propio archivo y la carga se queda esperando sin dar error
  optimizeDeps: { exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'] },
  worker: { format: 'es' },
  server: { headers: isolation },
  preview: { headers: isolation },
  test: { environment: 'node', include: ['tests/**/*.test.ts'] },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1500,
  },
})
