<p align="center">
  <img src="assets/logo/logo.png" alt="Unhevc logo" width="120">
</p>

<h1 align="center">Unhevc</h1>

<p align="center">
  <b>Converts HEVC phone videos to H.264 so Windows can open them without buying codecs.</b>
  Same resolution, same frame rate and untouched audio.
  <i>Everything happens in your browser: your videos are never uploaded to any server.</i>
</p>

<p align="center">
  <a href="README.md">Español</a> · <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://github.com/Cris223511/unhevc/actions/workflows/ci.yml"><img src="https://github.com/Cris223511/unhevc/actions/workflows/ci.yml/badge.svg" alt="continuous integration status"></a>
  <a href="https://github.com/Cris223511/unhevc/releases/latest"><img src="https://img.shields.io/github/v/release/Cris223511/unhevc?label=version&color=0b9566" alt="latest version"></a>
  <img src="https://img.shields.io/badge/React-19-0b9566" alt="react 19">
  <img src="https://img.shields.io/badge/TypeScript-7-0b9566" alt="typescript 7">
  <img src="https://img.shields.io/badge/Vite-8-0b9566" alt="vite 8">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license"></a>
</p>

---

## Live demo

Unhevc runs **directly in the browser**, with nothing to install and no account to create.

**[unhevc.vercel.app](https://unhevc.vercel.app)**

Open it, drop your videos or a whole folder and choose where to save the converted files. The changes in each version are listed in the [changelog](CHANGELOG.md).

<p align="center">
  <img src="assets/screenshots/inicio.png" alt="Unhevc home screen" width="49%">
  <img src="assets/screenshots/convirtiendo.png" alt="video list during a conversion" width="49%">
</p>

## The problem it solves

Phones record in **HEVC** (H.265) because it takes half the space of the previous format. Windows does not ship that codec for free, so after copying the videos to a computer the player shows the message "You need a new codec to play this item" (error 0xc00d5212) and the store offers a paid extension.

The file is not damaged. It is simply compressed with a codec that Windows does not include. Unhevc compresses it again as **H.264**, which opens on any device, and keeps everything else as it was.

## Features

- **No limit on count or size.** Hundreds of videos can be added, loose or in folders. Each video is read and written in parts, so a multi-gigabyte file does not fill the memory.
- **Saves straight to a folder.** In Chrome and Edge a folder on the computer is chosen and each video is written there as soon as it finishes, with its original name and subfolder structure. In other browsers the results are downloaded one by one or as a .zip.
- **Never replaces a file.** If a file with the same name already exists at the destination, the new one is saved as `name_h264.mp4`.
- **Keeps what matters.** Resolution (4K included), frame rate, the orientation of vertical videos, the recording date and the audio, which is copied unchanged when it is already AAC or MP3.
- **Converts only what is needed.** Videos that are already MP4 with H.264 are marked as compatible and left alone. MKV files with H.264 only change container, losslessly.
- **HDR videos.** HDR10, HLG and Dolby Vision are converted to standard colors, which is what Windows displays correctly in H.264.
- **Three quality levels.** Same as the original (default), lighter or maximum quality. The bitrate is computed for each video from its resolution, frame rate and source codec.
- **A loader with real figures.** During a batch it shows the current video, the speed relative to real time, the remaining time and the amount written to disk.
- **Side by side check** of the original and the converted file at the same second.
- **You decide what is stored.** A first notice and a cookies page allow settings memory and the global counter of converted videos to be enabled separately.
- **Spanish and English,** with light and dark themes.

## Formats

| Container | Examples | Engine |
| --------- | -------- | ------ |
| MP4, MOV, 3GP | Phones, cameras, iPhone | Graphics card |
| MKV, WebM | Downloads, screen recordings | Graphics card |
| TS, MTS, M2TS | Camcorders, television | Graphics card |
| AVI, WMV, FLV, MPG, VOB | Older formats | Fallback (ffmpeg) |

Each file is identified by its first bytes rather than its extension. Anything that is not a video is set aside and listed in a notice.

## How it works inside

Two engines produce the same result.

- **Graphics card.** Uses [WebCodecs](https://developer.mozilla.org/docs/Web/API/WebCodecs_API) through [Mediabunny](https://mediabunny.dev/) to decode HEVC and encode H.264 with the device hardware, inside a Web Worker. One minute of 1080p video usually takes between 10 and 20 seconds.
- **Fallback.** Uses multithreaded [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm). It handles containers that WebCodecs cannot read and devices without an HEVC decoder. It is several times slower and accepts files up to 2 GB.

Videos are processed one at a time, because the graphics card is already fully busy with one, and some devices do not allow two HEVC decoders at once.

## Security and privacy

> **Your videos are processed entirely on your device.** Nothing is uploaded to any server. There are no accounts, no tracking and no analytics. The only thing that may be sent, and only if allowed in the cookie preferences, is the number of videos converted at the end of a batch, for the global counter on the How it works page.

- Originals are only read. Unhevc never writes over them.
- The real content of each file is validated, not just its extension.
- Security headers and a strict content policy, with no third party scripts.

## Technologies

| Component | Tool | Purpose |
| --------- | ---- | ------- |
| Interface | [React 19](https://react.dev/) and [TypeScript 7](https://www.typescriptlang.org/) | The application, with strict typing |
| Bundling | [Vite 8](https://vite.dev/) | Development server and production build |
| Styles | [Tailwind CSS 4](https://tailwindcss.com/) | Layout and the light or dark theme |
| Video | [Mediabunny](https://mediabunny.dev/) and WebCodecs | Reading, converting and writing videos with the graphics card |
| Fallback | [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm) | Older formats and devices without an HEVC decoder |
| Files | File System Access and OPFS | Writing results to disk without holding them in memory |
| Zip files | [fflate](https://github.com/101arrowz/fflate) | Building the download .zip in parts |
| Deployment | [Vercel](https://vercel.com/) | Static site with one function for the global counter (Upstash Redis) |

## Run locally

Requires **Node.js 22** or later.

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
  lib/media/      header reading, decisions and both conversion engines
  lib/runner.ts   the work queue, the destination and downloads
  lib/intake.ts   incoming files and folders, with video detection
  lib/output.ts   writing to the chosen folder or to the site storage
  components/     home, workspace, rows, settings and comparison
  pages/          home, how it works and legal texts
api/stats.ts      global counter function
tests/            vitest tests
```

## Preventing the problem

On iPhone, under Settings, Camera, Formats, choose "Most Compatible". On Samsung phones, in the camera settings, turn off "High efficiency videos" in the advanced recording options. Other phones have a similar option.

## Contributing

Bug reports and ideas are welcome in the [issues](https://github.com/Cris223511/unhevc/issues). To contribute code, open a *pull request*.

## License

**MIT** © [Cris223511](https://github.com/Cris223511). You are free to use, modify and share it. The full text is in the [LICENSE](LICENSE) file.

The fallback engine loads the ffmpeg.wasm files in the browser, which are distributed under GPL 2.0 or later, and Mediabunny is distributed under MPL 2.0.
