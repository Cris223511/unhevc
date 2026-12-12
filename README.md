<p align="center">
  <img src="assets/logo/logo.png" alt="logo de Unhevc" width="120">
</p>

<h1 align="center">Unhevc</h1>

<p align="center">
  <b>Convierte los videos HEVC del celular a H.264 para que Windows los abra sin comprar códecs.</b>
  Misma resolución, mismos cuadros por segundo y el sonido intacto.
  <i>Todo ocurre en tu navegador: tus videos no se suben a ningún servidor.</i>
</p>

<p align="center">
  <a href="README.md">Español</a> · <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://github.com/Cris223511/unhevc/actions/workflows/ci.yml"><img src="https://github.com/Cris223511/unhevc/actions/workflows/ci.yml/badge.svg" alt="estado de la integración continua"></a>
  <a href="https://github.com/Cris223511/unhevc/releases/latest"><img src="https://img.shields.io/github/v/release/Cris223511/unhevc?label=versi%C3%B3n&color=0b9566" alt="última versión"></a>
  <img src="https://img.shields.io/badge/React-19-0b9566" alt="react 19">
  <img src="https://img.shields.io/badge/TypeScript-7-0b9566" alt="typescript 7">
  <img src="https://img.shields.io/badge/Vite-8-0b9566" alt="vite 8">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-MIT-green" alt="licencia MIT"></a>
</p>

---

## Demo en vivo

Unhevc se usa **directamente en el navegador**, sin instalar nada ni crear una cuenta.

**[unhevc.vercel.app](https://unhevc.vercel.app)**

Ábrelo, suelta tus videos o una carpeta entera y elige dónde guardar los convertidos. Los cambios de cada versión están en el [historial de cambios](CHANGELOG.md).

<p align="center">
  <img src="assets/screenshots/inicio.png" alt="pantalla de inicio de Unhevc" width="49%">
  <img src="assets/screenshots/convirtiendo.png" alt="lista de videos durante la conversión" width="49%">
</p>

## El problema que resuelve

Los celulares graban en **HEVC** (H.265) porque ocupa la mitad que el formato anterior. Windows no trae ese códec gratis, así que al copiar los videos a la computadora el reproductor muestra el aviso «Necesitas un códec nuevo para reproducir este elemento» (error 0xc00d5212) y la tienda ofrece la extensión de pago.

El archivo no está dañado. Solo está comprimido con un códec que Windows no incluye. Unhevc lo vuelve a comprimir en **H.264**, que se abre en cualquier equipo, y conserva lo demás tal como estaba.

## Características

- **Sin límite de cantidad ni de peso.** Se pueden añadir cientos de videos, sueltos o en carpetas. Cada video se lee y se escribe por partes, así que uno de varios gigas no llena la memoria.
- **Guarda directo en una carpeta.** En Chrome y Edge se elige una carpeta del equipo y cada video se escribe ahí en cuanto termina, con su mismo nombre y la estructura de subcarpetas. En los demás navegadores los resultados se descargan uno por uno o en un .zip.
- **Nunca reemplaza un archivo.** Si en el destino ya existe uno con el mismo nombre, el nuevo se guarda como `nombre_h264.mp4`.
- **Conserva lo importante.** La resolución (incluido el 4K), los cuadros por segundo, la orientación de los videos verticales, la fecha de grabación y el sonido, que se copia sin cambios cuando ya es AAC o MP3.
- **Solo convierte lo necesario.** Los videos que ya son MP4 con H.264 se marcan como compatibles y no se tocan. Los MKV con H.264 solo cambian de envase, sin pérdida.
- **Videos HDR.** Los HDR10, HLG y Dolby Vision pasan a colores estándar, que es lo que Windows muestra bien en H.264.
- **Tres niveles de calidad.** Igual al original (por defecto), más liviano o máxima calidad. La cantidad de bits se calcula para cada video según su resolución, su fluidez y el códec de origen.
- **Cargador con datos reales.** Durante la tanda se ve el video en curso, la velocidad respecto al tiempo real, el tiempo restante y lo escrito en disco.
- **Comparación** del original con el convertido en el mismo segundo.
- **Tú decides qué se guarda.** Un aviso inicial y una página de cookies permiten activar por separado la memoria de los ajustes y el contador global de videos convertidos.
- **Español e inglés,** con tema claro y oscuro.

## Formatos

| Envase | Ejemplos | Motor |
| ------ | -------- | ----- |
| MP4, MOV, 3GP | Celulares, cámaras, iPhone | Tarjeta gráfica |
| MKV, WebM | Descargas, grabaciones de pantalla | Tarjeta gráfica |
| TS, MTS, M2TS | Videocámaras, televisión | Tarjeta gráfica |
| AVI, WMV, FLV, MPG, VOB | Formatos antiguos | Respaldo (ffmpeg) |

Cada archivo se identifica por sus primeros bytes y no por su extensión. Lo que no es video se aparta y se muestra en un aviso.

## Cómo funciona por dentro

Hay dos motores que producen el mismo resultado.

- **Tarjeta gráfica.** Usa [WebCodecs](https://developer.mozilla.org/docs/Web/API/WebCodecs_API) a través de [Mediabunny](https://mediabunny.dev/) para decodificar el HEVC y codificar el H.264 con el hardware del equipo, dentro de un Web Worker. Un minuto de video en 1080p suele tardar entre 10 y 20 segundos.
- **Respaldo.** Usa [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm) con varios hilos. Entra con los envases que WebCodecs no lee y en los equipos sin decodificador de HEVC. Es varias veces más lento y admite archivos de hasta 2 GB.

Los videos se procesan de uno en uno, porque la tarjeta gráfica ya trabaja al máximo con uno solo y hay equipos que no admiten dos decodificadores de HEVC a la vez.

## Seguridad y privacidad

> **Tus videos se procesan por completo en tu equipo.** Nada se sube a ningún servidor. No hay cuentas, ni seguimiento, ni analítica. Lo único que puede enviarse, y solo si lo permites en las preferencias de cookies, es la cantidad de videos convertidos al terminar una tanda, para el contador global de la página Cómo funciona.

- Los originales solo se leen. Unhevc nunca escribe sobre ellos.
- Se valida el contenido real de cada archivo, no solo la extensión.
- Cabeceras de seguridad y política de contenido estricta, sin scripts de terceros.

## Tecnologías

| Componente | Herramienta | Para qué se usa |
| ---------- | ----------- | --------------- |
| Interfaz | [React 19](https://react.dev/) y [TypeScript 7](https://www.typescriptlang.org/) | La aplicación, con tipado estricto |
| Empaquetado | [Vite 8](https://vite.dev/) | Servidor de desarrollo y build de producción |
| Estilos | [Tailwind CSS 4](https://tailwindcss.com/) | El diseño y el tema claro u oscuro |
| Video | [Mediabunny](https://mediabunny.dev/) y WebCodecs | Leer, convertir y escribir los videos con la tarjeta gráfica |
| Respaldo | [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm) | Formatos antiguos y equipos sin decodificador de HEVC |
| Archivos | File System Access y OPFS | Escribir los resultados en disco sin pasar por la memoria |
| Archivos zip | [fflate](https://github.com/101arrowz/fflate) | Armar el .zip de descarga por partes |
| Despliegue | [Vercel](https://vercel.com/) | Sitio estático con una función para el contador global (Upstash Redis) |

## Ejecutar en local

Hace falta **Node.js 22** o superior.

```
npm install
npm run dev
```

## Comandos

| Comando | Qué hace |
| ------- | -------- |
| `npm run dev` | Servidor de desarrollo con recarga en caliente. |
| `npm run build` | Comprueba los tipos y genera la versión de producción en `dist`. |
| `npm run preview` | Sirve en local el resultado del build. |
| `npm test` | Corre los tests automáticos. |

## Estructura

```
src/
  lib/media/      lectura de cabeceras, decisiones y los dos motores de conversión
  lib/runner.ts   la cola de trabajo, el destino y las descargas
  lib/intake.ts   archivos y carpetas que llegan, con la detección de lo que es video
  lib/output.ts   escritura en la carpeta elegida o en el almacenamiento del sitio
  components/     portada, área de trabajo, filas, ajustes y comparación
  pages/          inicio, cómo funciona y textos legales
api/stats.ts      función del contador global
tests/            pruebas con vitest
```

## Prevenir el problema

En el iPhone, en Ajustes, Cámara, Formatos, se elige «Más compatible». En los Samsung, en los ajustes de la cámara, se desactiva «Videos de alta eficiencia» dentro de las opciones de grabación avanzadas. Los demás celulares tienen una opción parecida.

## Contribuir

Los reportes de errores y las ideas son bienvenidos en los [issues](https://github.com/Cris223511/unhevc/issues). Para aportar código, abre un *pull request*.

## Licencia

**MIT** © [Cris223511](https://github.com/Cris223511). Puedes usarlo, modificarlo y compartirlo con libertad. El texto completo está en el archivo [LICENSE](LICENSE).

El motor de respaldo carga en el navegador los archivos de ffmpeg.wasm, que se distribuyen con licencia GPL 2.0 o posterior, y Mediabunny se distribuye con licencia MPL 2.0.
