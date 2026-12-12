# Historial de cambios

Este documento recoge los cambios importantes de Unhevc, de la versión más reciente a la más antigua. Cada versión publicada tiene además su entrada en las [releases del repositorio](https://github.com/Cris223511/unhevc/releases).

El formato sigue la convención de [Keep a Changelog](https://keepachangelog.com/es/) y el versionado es [semántico](https://semver.org/lang/es/). El primer número marca los cambios mayores, el segundo las funciones nuevas y el tercero las correcciones.

## 1.1.0 (2026-12-12)

- **Convertir y descargar, sin elegir carpeta.** Al pulsar Convertir los videos se procesan de inmediato. Al terminar, cada fila tiene su botón Descargar y el resumen ofrece descargar todo en un .zip o uno por uno. Los archivos llegan a la carpeta de descargas del navegador. Guardar directamente en una carpeta del equipo pasa a ser una opción de los ajustes, desactivada por defecto.
- **Diseño nuevo.** Tema claro por defecto, tipografía Instrument Sans, colores planos y esquinas moderadas. Se retiraron los brillos de fondo, la trama de puntos, los degradados de los botones y las palabras resaltadas en los títulos.
- **Portada.** La zona para añadir videos ocupa el centro de la página. Debajo se explica el aviso de Windows y de dónde vienen los videos en HEVC, que no son solo los de celulares, sino también los de cámaras, drones, cámaras de seguridad y grabaciones de pantalla.
- **Textos revisados** en español y en inglés, con una redacción formal y sin referirse solo a los celulares.
- **Textos legales ampliados.** La política de privacidad, los términos y la política de cookies tienen ahora una introducción, un resumen y secciones numeradas con un índice lateral.
- **Página Cómo funciona.** Los formatos se muestran en una tabla con su origen habitual y lo que hace Unhevc con cada uno.
- **Imagen para redes sociales y capturas** actualizadas al diseño nuevo, con fragmentos de películas abiertas de la Blender Foundation.

## 1.0.0 (2026-12-12)

Primera versión publicada.

- **Conversión de HEVC a H.264 en el navegador.** Los videos grabados en HEVC se convierten a MP4 con H.264, que Windows reproduce sin extensiones de pago. Se conservan la resolución, los cuadros por segundo, la orientación, la fecha de grabación y el sonido.
- **Dos motores.** El principal usa WebCodecs y la tarjeta gráfica a través de Mediabunny. El de respaldo usa ffmpeg.wasm con varios hilos y entra con AVI, WMV, FLV, MPG y en los equipos sin decodificador de HEVC.
- **Sin límite de cantidad ni de peso.** Videos sueltos o carpetas enteras, leídos y escritos por partes. Los archivos que no son video se apartan mirando sus primeros bytes.
- **Guardado directo en una carpeta.** En Chrome y Edge cada video se escribe en la carpeta elegida en cuanto termina, con la misma estructura de subcarpetas. En los demás navegadores se descarga uno por uno o en un .zip. Ningún archivo existente se reemplaza.
- **Decisiones por video.** Los MP4 con H.264 se marcan como compatibles, los MKV con H.264 solo cambian de envase, los HDR pasan a colores estándar y los de más de 4K se reducen a 4K. La cantidad de bits depende de la resolución, la fluidez y el códec de origen, con tres niveles de calidad.
- **Cargador de la tanda.** Muestra el video en curso con su miniatura, el avance del video y de la tanda, la velocidad respecto al tiempo real, el tiempo restante y lo escrito en disco, y al final un resumen.
- **Comparación.** Cada video convertido se puede reproducir y alternar con el original en el mismo segundo.
- **Página Cómo funciona** con la explicación del problema, lo que se conserva y lo que cambia, los motores, los formatos, la seguridad, las preguntas frecuentes y el contador global de videos convertidos.
- **Preferencias de almacenamiento.** La memoria de los ajustes y el contador global se activan por separado desde el aviso inicial o la página de cookies.
- **Español e inglés,** tema claro y oscuro, y textos legales de privacidad, términos y cookies.
