<p align="center">
  <img src="assets/logo/logo.png" alt="logo de Unhevc" width="120">
</p>

<h1 align="center">Unhevc</h1>

<p align="center">
  <b>Convierte videos HEVC (H.265) a H.264 para reproducirlos en Windows sin instalar códecs.</b><br>
  Conserva la resolución, los cuadros por segundo y el sonido, y no sube los archivos a ningún servidor.
</p>

<p align="center">
  <a href="README.md">Español</a> · <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://github.com/Cris223511/unhevc/actions/workflows/ci.yml"><img src="https://github.com/Cris223511/unhevc/actions/workflows/ci.yml/badge.svg" alt="estado de la integración continua"></a>
  <a href="https://github.com/Cris223511/unhevc/releases/latest"><img src="https://img.shields.io/github/v/release/Cris223511/unhevc?label=versi%C3%B3n&color=0b875b" alt="última versión"></a>
  <img src="https://img.shields.io/badge/React-19-0b875b" alt="react 19">
  <img src="https://img.shields.io/badge/TypeScript-7-0b875b" alt="typescript 7">
  <img src="https://img.shields.io/badge/Vite-8-0b875b" alt="vite 8">
  <a href="LICENSE"><img src="https://img.shields.io/badge/licencia-MIT-green" alt="licencia MIT"></a>
</p>

---

## Demo en vivo

Unhevc funciona directamente en el navegador. No requiere instalar programas ni crear una cuenta, y es gratuito.

**[unhevc.vercel.app](https://unhevc.vercel.app)**

Se añaden los videos o una carpeta completa, se pulsa Convertir y, al terminar, cada video se descarga con un clic o todos juntos en un .zip. Los cambios de cada versión están en el [historial de cambios](CHANGELOG.md).

<p align="center">
  <img src="assets/screenshots/inicio.png" alt="pantalla de inicio de Unhevc" width="49%">
  <img src="assets/screenshots/convirtiendo.png" alt="lista de videos durante la conversión" width="49%">
</p>
<p align="center">
  <img src="assets/screenshots/terminado.png" alt="resumen al terminar la conversión, con los botones de descarga" width="49%">
  <img src="assets/screenshots/como-funciona.png" alt="página Cómo funciona" width="49%">
</p>

## El problema que resuelve

Windows 10 y Windows 11 no incluyen el decodificador de **HEVC**, también llamado H.265. Al abrir uno de estos videos, el reproductor muestra el aviso «Necesitas un códec nuevo para reproducir este elemento» (error 0xc00d5212), o reproduce el sonido sin imagen. Microsoft vende la extensión que lo resuelve, porque HEVC está sujeto a patentes.

HEVC ocupa cerca de la mitad que H.264 con la misma calidad, por eso lo usan muchos dispositivos y programas.

- Celulares, como el iPhone con la opción «Alta eficiencia» y muchos Android al grabar en 4K o a 60 cuadros por segundo.
- Cámaras de acción y drones, como GoPro, DJI e Insta360.
- Cámaras fotográficas y videocámaras en sus modos de 4K y de 10 bits.
- Cámaras de seguridad y grabadores NVR.
- Grabaciones de pantalla y de juegos con OBS Studio, NVIDIA ShadowPlay o AMD ReLive.

El archivo no está dañado. Unhevc vuelve a comprimir la imagen en **H.264**, que se reproduce en cualquier equipo, y conserva lo demás tal como estaba.

## Características

- **Convertir y descargar.** Al pulsar Convertir, los videos se procesan uno tras otro sin pedir ninguna carpeta. Al terminar, cada video se descarga en la carpeta de descargas del navegador, uno por uno o en un .zip.
- **Sin límite de cantidad ni de peso.** Se pueden añadir cientos de videos, sueltos o en carpetas. Cada video se lee y se escribe por partes, por lo que un archivo de varios gigas no ocupa la memoria.
- **Guardado opcional en una carpeta.** En Chrome y Edge, los ajustes permiten elegir una carpeta del equipo donde cada video se guarda apenas termina, con la misma estructura de subcarpetas. Es útil para lotes de muchos gigas.
- **Ningún archivo se reemplaza.** Si ya existe uno con el mismo nombre, el nuevo se guarda como `nombre_h264.mp4`.
- **Se conserva lo importante.** La resolución, incluido el 4K, los cuadros por segundo, la orientación de los videos verticales, la fecha de grabación y el sonido, que se copia sin cambios cuando ya está en AAC o MP3.
- **Solo se convierte lo necesario.** Los MP4 con H.264 se marcan como compatibles y no se modifican. Los MKV con H.264 solo cambian de contenedor, sin pérdida.
- **Videos HDR.** Los videos HDR10, HLG y Dolby Vision pasan a color estándar (SDR), que es lo que Windows muestra correctamente en H.264.
- **Tres niveles de calidad.** Igual al original, que es el predeterminado, archivos más livianos o máxima calidad. La cantidad de datos se calcula para cada video según su resolución, sus cuadros por segundo y el códec de origen.
- **Progreso detallado.** Durante la conversión se muestran el video en curso, el progreso total, la velocidad respecto al tiempo real, el tiempo restante y lo escrito en disco.
- **Comparación** del original con el convertido en el mismo segundo del video.
- **Preferencias de almacenamiento.** La memoria de los ajustes y el contador global de videos convertidos se activan por separado.
- **Español e inglés,** con tema claro por defecto y tema oscuro.

## Formatos

| Formato | Origen habitual | Motor |
| ------- | --------------- | ----- |
| MP4, MOV, 3GP | Celulares, cámaras, drones y grabadores de pantalla | Tarjeta gráfica |
| MKV, WebM | Grabaciones de OBS, descargas y videos web | Tarjeta gráfica |
| TS, MTS, M2TS | Videocámaras AVCHD y grabaciones de televisión | Tarjeta gráfica |
| AVI, WMV, FLV, MPG, VOB | Formatos antiguos | Respaldo (ffmpeg) |

Cada archivo se identifica por sus primeros bytes y no por su extensión. Lo que no es video se aparta y se informa en un aviso.

## Cómo funciona por dentro

Hay dos motores que producen el mismo resultado.

- **Tarjeta gráfica.** Usa [WebCodecs](https://developer.mozilla.org/docs/Web/API/WebCodecs_API) a través de [Mediabunny](https://mediabunny.dev/) para decodificar el HEVC y codificar el H.264 con el hardware del equipo, dentro de un Web Worker. Un minuto de video en 1080p suele tardar entre 10 y 20 segundos.
- **Respaldo.** Usa [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm) con varios hilos. Se encarga de los formatos que WebCodecs no lee y de los equipos sin decodificador de HEVC. Es varias veces más lento y admite archivos de hasta 2 GB.

Los videos se procesan de uno en uno, porque la tarjeta gráfica ya trabaja al máximo con un solo video y hay equipos que no admiten dos decodificadores de HEVC a la vez. Los resultados se escriben por partes en el almacenamiento privado del sitio (OPFS), que está en el disco, y desde ahí se descargan.

## Seguridad y privacidad

> **Los videos se procesan por completo en el equipo.** Ningún archivo se sube a un servidor. No hay cuentas, seguimiento ni analítica. Lo único que puede enviarse, y solo con permiso, es la cantidad de videos convertidos al terminar una tanda, para el contador global de la página Cómo funciona.

- Los originales solo se leen. Unhevc nunca escribe sobre ellos.
- Se valida el contenido real de cada archivo, no solo la extensión.
- El sitio usa cabeceras de seguridad y una política de contenido estricta, sin scripts de terceros.

Los textos completos están en la [política de privacidad](https://unhevc.vercel.app/privacidad), los [términos y condiciones](https://unhevc.vercel.app/terminos) y la [política de cookies](https://unhevc.vercel.app/cookies).

## Tecnologías

| Componente | Herramienta | Para qué se usa |
| ---------- | ----------- | --------------- |
| Interfaz | [React 19](https://react.dev/) y [TypeScript 7](https://www.typescriptlang.org/) | La aplicación, con tipado estricto |
| Empaquetado | [Vite 8](https://vite.dev/) | Servidor de desarrollo y build de producción |
| Estilos | [Tailwind CSS 4](https://tailwindcss.com/) | El diseño y los temas claro y oscuro |
| Tipografía | [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) y JetBrains Mono | Textos y datos técnicos |
| Video | [Mediabunny](https://mediabunny.dev/) y WebCodecs | Leer, convertir y escribir los videos con la tarjeta gráfica |
| Respaldo | [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm) | Formatos antiguos y equipos sin decodificador de HEVC |
| Archivos | OPFS y File System Access | Escribir los resultados en disco sin pasar por la memoria |
| Archivos zip | [fflate](https://github.com/101arrowz/fflate) | Armar el .zip de descarga por partes |
| Despliegue | [Vercel](https://vercel.com/) | Sitio estático con una función para el contador global (Upstash Redis) |

## Ejecutar en local

Se necesita **Node.js 22** o superior.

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
| `npm test` | Ejecuta las pruebas automáticas. |

## Estructura

```
src/
  lib/media/      lectura de cabeceras, decisiones y los dos motores de conversión
  lib/runner.ts   la cola de trabajo, el destino y las descargas
  lib/intake.ts   archivos y carpetas que llegan, con la detección de lo que es video
  lib/output.ts   escritura en el almacenamiento del sitio o en la carpeta elegida
  components/     portada, área de trabajo, filas, ajustes y comparación
  pages/          inicio, cómo funciona y textos legales
api/stats.ts      función del contador global
tests/            pruebas con vitest
```

## Evitar grabar en HEVC

En el iPhone, en Ajustes, Cámara, Formatos, se elige «Más compatible». En Android, la opción suele llamarse «Videos de alta eficiencia» o «HEVC» dentro de los ajustes de grabación de la cámara. En cámaras, drones y programas de grabación se elige H.264 o AVC como códec de video.

## Contribuir

Los reportes de errores y las propuestas se reciben en los [issues](https://github.com/Cris223511/unhevc/issues). Para aportar código, se puede abrir un *pull request*.

## Licencia

**MIT** © [Cris223511](https://github.com/Cris223511). El código se puede usar, modificar y compartir libremente. El texto completo está en el archivo [LICENSE](LICENSE).

El motor de respaldo carga en el navegador los archivos de ffmpeg.wasm, que se distribuyen con licencia GPL 2.0 o posterior, y Mediabunny se distribuye con licencia MPL 2.0. Las capturas usan fragmentos de las películas abiertas *Sintel*, *Big Buck Bunny* y *Tears of Steel*, de la Blender Foundation, con licencia CC BY.
