# Video Editor (Electron + React + FFmpeg)

This project stitches together a desktop video-editing experience using an Electron shell, a Vite + React renderer, and Node/FFmpeg helpers for heavy media work. The baseline features let you:

- Load a source video
- Attach an external audio track
- Cut a sub-clip by start/end timestamps
- Split the video into equal-length segments
- Break a video at any timestamp and insert another clip seamlessly

> ⚠️ **FFmpeg is required.** Install the FFmpeg CLI and ensure the `ffmpeg` binary is available on your system `PATH`. On Windows you can use [ffmpeg.org/download.html](https://ffmpeg.org/download.html) or [gyan.dev](https://www.gyan.dev/ffmpeg/builds/).

---

## Folder Layout

```
video-editor/
├─ backend/           # Re-usable FFmpeg helpers (Express boilerplate kept for future APIs)
│  ├─ controllers/
│  ├─ utils/
│  └─ index.js
├─ electron/          # Electron main process + preload bridge
├─ frontend/          # Vite + React renderer
└─ README.md          # You are here
```

### Key Files

- `electron/main.js` – boots the Electron window, registers IPC handlers, and calls the FFmpeg helpers.
- `electron/preload.js` – exposes a safe `window.mediaAPI` bridge for the renderer.
- `frontend/src/App.jsx` – React UI for picking media, merging audio, cutting clips, and splitting segments.
- `backend/utils/ffmpeg.js` – thin wrappers around `fluent-ffmpeg` for cut/merge/split operations.

---

## Installation

1. **Install dependencies per package**

   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   cd ../electron && npm install
   ```

   (Run each command from the repository root. The three folders manage their own packages.)

2. **Verify FFmpeg**

   ```bash
   ffmpeg -version
   ```

   If the command fails, install FFmpeg and add it to your `PATH` before continuing.

---

## Development Workflow

Open two terminals from the repo root:

1. **Renderer (Vite + React)**

   ```bash
   cd frontend
   npm run dev
   ```

   This serves the UI at `http://localhost:5173`.

2. **Electron shell**

   ```bash
   cd electron
   npm run start
   ```

   The Electron app will launch and load the renderer URL. Developer tools open automatically in dev mode.

> The Express backend (`backend/index.js`) is optional. Electron currently calls the FFmpeg helpers directly via IPC, but you can start the server (`node index.js`) if you want REST endpoints for other clients.

---

## Using the App

1. Click **Pick Video** and choose a local video file.
2. (Optional) Click **Pick Audio** to load an external audio track.
3. Use **Merge Audio Track** to create a new video with the added audio.
4. Use **Cut Clip** with start/end times (in seconds) to export a sub-clip.
5. Use **Split Video** to divide the source into equal-length segments.
6. Use **Insert Clip Into Video** to choose another clip, set the base start/end timestamps where it should be inserted, and define the clip’s own start/end segment to splice in.
7. Results are written under your OS video folder (e.g., `Videos/VideoEditor/exports` on Windows). Use **Show in folder** to reveal the files.

---

## Packaging (future work)

When ready to distribute:

1. Build the renderer:

   ```bash
   cd frontend
   npm run build
   ```

2. Update `electron/main.js` (already loads the production `dist` bundle when packaged).
3. Add an Electron builder config (e.g., `electron-builder.yml`) and install `electron-builder` to produce installers.

---

## Troubleshooting

- **FFmpeg errors** – confirm FFmpeg is installed and supports the codecs in your media files.
- **No files produced** – check the status bar in the UI and review the console (`View → Toggle Developer Tools`) for stack traces.
- **Security restrictions** – all file access happens via the preload bridge. Avoid enabling `nodeIntegration` in the renderer.

Happy editing! 🎬



"# VideoAudioEditor" 
