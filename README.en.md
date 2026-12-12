<p align="center">
  <img src="assets/logo/logo.png" alt="Unhevc logo" width="120">
</p>

<h1 align="center">Unhevc</h1>

<p align="center">
  <b>Converts HEVC (H.265) videos to H.264 so they play on Windows without installing codecs.</b><br>
  Resolution, frame rate and sound are kept, and the files are never uploaded to a server.
</p>

<p align="center">
  <a href="README.md">Español</a> · <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://github.com/Cris223511/unhevc/actions/workflows/ci.yml"><img src="https://github.com/Cris223511/unhevc/actions/workflows/ci.yml/badge.svg" alt="continuous integration status"></a>
  <a href="https://github.com/Cris223511/unhevc/releases/latest"><img src="https://img.shields.io/github/v/release/Cris223511/unhevc?label=version&color=0b875b" alt="latest version"></a>
  <img src="https://img.shields.io/badge/React-19-0b875b" alt="react 19">
  <img src="https://img.shields.io/badge/TypeScript-7-0b875b" alt="typescript 7">
  <img src="https://img.shields.io/badge/Vite-8-0b875b" alt="vite 8">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license"></a>
</p>

---

## Live demo

Unhevc runs directly in the browser. It requires no installation or account, and it is free.

**[unhevc.vercel.app](https://unhevc.vercel.app)**

Add the videos or a whole folder, press Convert and, when it finishes, download each video with one click or all of them together as a .zip. The changes in each version are listed in the [changelog](CHANGELOG.md).

<p align="center">
  <img src="assets/screenshots/inicio.png" alt="Unhevc home screen" width="49%">
  <img src="assets/screenshots/convirtiendo.png" alt="video list during the conversion" width="49%">
</p>
<p align="center">
  <img src="assets/screenshots/terminado.png" alt="summary when the conversion ends, with the download buttons" width="49%">
  <img src="assets/screenshots/como-funciona.png" alt="How it works page" width="49%">
</p>

## The problem it solves

Windows 10 and Windows 11 do not include the **HEVC** decoder, also known as H.265. When one of these videos is opened, the player shows the message "You need a new codec to play this item" (error 0xc00d5212), or plays the sound without a picture. Microsoft sells the extension that fixes it, because HEVC is covered by patents.

HEVC takes about half the space of H.264 at the same quality, which is why many devices and programs use it.

- Phones, such as iPhone with the "High Efficiency" option and many Android phones when recording in 4K or at 60 frames per second.
- Action cameras and drones, such as GoPro, DJI and Insta360.
- Cameras and camcorders in their 4K and 10-bit modes.
- Security cameras and NVR recorders.
- Screen and game recordings made with OBS Studio, NVIDIA ShadowPlay or AMD ReLive.

The file is not damaged. Unhevc compresses the picture again in **H.264**, which plays on any device, and keeps everything else as it was.

## Features

- **Convert and download.** Pressing Convert processes the videos one after another without asking for a folder. When finished, each video is downloaded to the browser's downloads folder, one by one or as a .zip.
- **No limit on number or size.** Hundreds of videos can be added, single or in folders. Each video is read and written in parts, so a file of several gigabytes does not fill the memory.
- **Optional saving to a folder.** In Chrome and Edge, the settings allow choosing a folder on the device where each video is saved as soon as it finishes, with the same subfolder structure. It is useful for batches of many gigabytes.
- **No file is ever replaced.** If a file with the same name already exists, the new one is saved as `name_h264.mp4`.
- **What matters is kept.** The resolution, including 4K, the frame rate, the orientation of vertical videos, the recording date and the sound, which is copied unchanged when it is already AAC or MP3.
- **Only what is needed is converted.** MP4 files with H.264 are marked as compatible and left untouched. MKV files with H.264 only change container, with no loss.
- **HDR videos.** HDR10, HLG and Dolby Vision videos are converted to standard color (SDR), which Windows displays correctly in H.264.
- **Three quality levels.** Same as the original, which is the default, smaller files or maximum quality. The amount of data is calculated for each video from its resolution, frame rate and source codec.
- **Detailed progress.** During the conversion the page shows the current video, the overall progress, the speed relative to real time, the time left and the data written to disk.
- **Comparison** of the original and the converted video at the same second.
- **Storage preferences.** Remembering the settings and the global counter of converted videos are enabled separately.
- **Spanish and English,** with a light theme by default and a dark theme.

## Formats

| Format | Usual source | Engine |
| ------ | ------------ | ------ |
| MP4, MOV, 3GP | Phones, cameras, drones and screen recorders | Graphics card |
| MKV, WebM | OBS recordings, downloads and web videos | Graphics card |
| TS, MTS, M2TS | AVCHD camcorders and TV recordings | Graphics card |
| AVI, WMV, FLV, MPG, VOB | Older formats | Fallback (ffmpeg) |

Each file is identified by its first bytes, not by its extension. Anything that is not a video is set aside and reported in a notice.

## How it works inside

There are two engines that produce the same result.

- **Graphics card.** Uses [WebCodecs](https://developer.mozilla.org/docs/Web/API/WebCodecs_API) through [Mediabunny](https://mediabunny.dev/) to decode HEVC and encode H.264 with the device's hardware, inside a Web Worker. One minute of 1080p video usually takes 10 to 20 seconds.
- **Fallback.** Uses multithreaded [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm). It handles the formats WebCodecs cannot read and devices without an HEVC decoder. It is several times slower and accepts files up to 2 GB.

Videos are processed one at a time, because the graphics card is already fully used by a single video and some devices do not allow two HEVC decoders at once. Results are written in parts to the origin private file system (OPFS), which is on disk, and downloaded from there.

## Security and privacy

> **Videos are processed entirely on the device.** No file is uploaded to a server. There are no accounts, tracking or analytics. The only thing that may be sent, and only with permission, is the number of videos converted at the end of a batch, for the global counter on the How it works page.

- Originals are only read. Unhevc never writes over them.
- The real content of each file is checked, not just the extension.
- The site uses security headers and a strict content policy, with no third-party scripts.

The full texts are in the [privacy policy](https://unhevc.vercel.app/privacidad), the [terms and conditions](https://unhevc.vercel.app/terminos) and the [cookie policy](https://unhevc.vercel.app/cookies).

## Technologies

| Component | Tool | Used for |
| --------- | ---- | -------- |
| Interface | [React 19](https://react.dev/) and [TypeScript 7](https://www.typescriptlang.org/) | The application, with strict typing |
| Bundling | [Vite 8](https://vite.dev/) | Development server and production build |
| Styles | [Tailwind CSS 4](https://tailwindcss.com/) | The design and the light and dark themes |
| Typography | [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) and JetBrains Mono | Text and technical data |
| Video | [Mediabunny](https://mediabunny.dev/) and WebCodecs | Reading, converting and writing videos with the graphics card |
| Fallback | [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm) | Older formats and devices without an HEVC decoder |
| Files | OPFS and File System Access | Writing results to disk without going through memory |
| Zip files | [fflate](https://github.com/101arrowz/fflate) | Building the download .zip in parts |
| Deployment | [Vercel](https://vercel.com/) | Static site with a function for the global counter (Upstash Redis) |

## Run locally

**Node.js 22** or later is required.

```
npm install
npm run dev
```

## Commands

| Command | What it does |
| ------- | ------------ |
| `npm run dev` | Development server with hot reload. |
| `npm run build` | Checks types and builds the production version into `dist`. |
| `npm run preview` | Serves the build output locally. |
| `npm test` | Runs the automated tests. |

## Structure

```
src/
  lib/media/      header reading, decisions and the two conversion engines
  lib/runner.ts   the work queue, the destination and the downloads
  lib/intake.ts   incoming files and folders, with video detection
  lib/output.ts   writing to the site storage or to the chosen folder
  components/     home, workspace, rows, settings and comparison
  pages/          home, how it works and legal texts
api/stats.ts      global counter function
tests/            tests with vitest
```

## Avoid recording in HEVC

On iPhone, go to Settings, Camera, Formats and choose "Most Compatible". On Android, the option is usually called "High efficiency video" or "HEVC" in the camera's recording settings. On cameras, drones and recording programs, choose H.264 or AVC as the video codec.

## Contributing

Bug reports and suggestions are welcome in the [issues](https://github.com/Cris223511/unhevc/issues). To contribute code, open a *pull request*.

## License

**MIT** © [Cris223511](https://github.com/Cris223511). The code can be used, modified and shared freely. The full text is in the [LICENSE](LICENSE) file.

The fallback engine loads the ffmpeg.wasm files in the browser, which are distributed under the GPL 2.0 or later, and Mediabunny is distributed under the MPL 2.0. The screenshots use excerpts from the open movies *Sintel*, *Big Buck Bunny* and *Tears of Steel* by the Blender Foundation, licensed under CC BY.
