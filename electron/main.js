const { app, BrowserWindow, ipcMain, dialog, shell } = require("electron");
const path = require("path");
const fs = require("fs");
const os = require("os");
const { randomUUID } = require("crypto");
const { pathToFileURL } = require("url");
const media = require("../backend/utils/ffmpeg");

const isDev = !app.isPackaged;

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function getExportsDir() {
  const exportsDir = path.join(app.getPath("videos"), "VideoEditor", "exports");
  ensureDir(exportsDir);
  return exportsDir;
}

function getSplitsDir() {
  const splitsDir = path.join(app.getPath("videos"), "VideoEditor", "splits");
  ensureDir(splitsDir);
  return splitsDir;
}

function createWorkspace() {
  const workspace = path.join(os.tmpdir(), "video-editor", randomUUID());
  ensureDir(workspace);
  return workspace;
}

async function cleanupWorkspace(dir) {
  if (!dir) return;
  await fs.promises.rm(dir, { recursive: true, force: true });
}

function fileHasContent(filePath) {
  try {
    const stats = fs.statSync(filePath);
    return stats.size > 0;
  } catch {
    return false;
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: !isDev
    }
  });

  if (isDev) {
    win.loadURL("http://localhost:5173");
    win.webContents.openDevTools({ mode: "detach" });
  } else {
    win.loadFile(path.join(__dirname, "../frontend/dist/index.html"));
  }
}

ipcMain.handle("dialog:open-file", async (_, { filters, allowMultiple } = {}) => {
  const properties = ["openFile"];

  if (allowMultiple) {
    properties.push("multiSelections");
  }

  const result = await dialog.showOpenDialog({
    properties,
    filters
  });

  if (result.canceled) {
    return [];
  }

  return result.filePaths;
});

ipcMain.handle("path:to-file-url", (_, filePath) => {
  if (!filePath) {
    return null;
  }

  return pathToFileURL(filePath).toString();
});

ipcMain.handle("media:merge-audio", async (_, { videoPath, audioPath }) => {
  if (!videoPath || !audioPath) {
    throw new Error("Video and audio paths are required");
  }

  const outputDir = getExportsDir();
  const outputPath = path.join(outputDir, `merged-${Date.now()}.mp4`);

  const resultPath = await media.merge(videoPath, audioPath, outputPath);
  return { outputPath: resultPath };
});

ipcMain.handle("media:cut", async (_, { inputPath, start, end }) => {
  if (!inputPath || typeof start !== "number" || typeof end !== "number") {
    throw new Error("Input path, start, and end times are required");
  }

  const outputDir = getExportsDir();
  const outputPath = path.join(
    outputDir,
    `cut-${Math.round(start)}-${Math.round(end)}-${Date.now()}.mp4`
  );

  const resultPath = await media.cut(inputPath, start, end, outputPath);
  return { outputPath: resultPath };
});

ipcMain.handle("media:split", async (_, { inputPath, segmentDuration }) => {
  if (!inputPath || !segmentDuration) {
    throw new Error("Input path and segment duration are required");
  }

  const splitsRoot = getSplitsDir();
  const batchDir = path.join(splitsRoot, Date.now().toString());
  ensureDir(batchDir);

  const outputs = await media.split(inputPath, segmentDuration, batchDir);
  return { outputDir: batchDir, outputs };
});

ipcMain.handle(
  "media:insert-video",
  async (
    _,
    { basePath, insertPath, baseStart, baseEnd, clipStart, clipEnd }
  ) => {
    if (!basePath || !insertPath) {
      throw new Error("Both base video and insert video paths are required");
    }

    const start = Number(baseStart);
    const end = Number(baseEnd);

    if (
      Number.isNaN(start) ||
      Number.isNaN(end) ||
      start < 0 ||
      end <= start
    ) {
      throw new Error("Provide valid base start/end times (end > start).");
    }

    const insertClipStart = Number(clipStart);
    const insertClipEnd = Number(clipEnd);

    if (
      Number.isNaN(insertClipStart) ||
      Number.isNaN(insertClipEnd) ||
      insertClipStart < 0 ||
      insertClipEnd <= insertClipStart
    ) {
      throw new Error(
        "Provide valid insert clip start/end times (end > start)."
      );
    }

    const baseDuration = await media.getDuration(basePath);
    if (!baseDuration) {
      throw new Error("Unable to read base video duration.");
    }
    if (end > baseDuration) {
      throw new Error("Base end time must be within the video duration.");
    }

    const insertClipDuration = await media.getDuration(insertPath);
    if (!insertClipDuration) {
      throw new Error("Unable to read insert clip duration.");
    }
    if (insertClipEnd > insertClipDuration) {
      throw new Error("Insert clip end time exceeds its duration.");
    }

    const workspace = createWorkspace();

    try {
      const beforePath =
        start > 0 ? path.join(workspace, "before.mp4") : null;
      const afterPath =
        end < baseDuration ? path.join(workspace, "after.mp4") : null;
      const insertSegmentPath = path.join(workspace, "insert-segment.mp4");

      if (beforePath) {
        await media.cut(basePath, 0, start, beforePath);
      }

      await media.cut(insertPath, insertClipStart, insertClipEnd, insertSegmentPath);

      if (afterPath) {
        await media.cut(basePath, end, undefined, afterPath);
      }

      const sequence = [];
      if (beforePath && fileHasContent(beforePath)) {
        sequence.push(beforePath);
      }
      sequence.push(insertSegmentPath);
      if (afterPath && fileHasContent(afterPath)) {
        sequence.push(afterPath);
      }

      const outputPath = path.join(getExportsDir(), `insert-${Date.now()}.mp4`);
      await media.concat(sequence, outputPath);

      return { outputPath };
    } finally {
      await cleanupWorkspace(workspace);
    }
  }
);

ipcMain.handle("shell:reveal-in-folder", (_, filePath) => {
  if (!filePath) {
    return false;
  }

  shell.showItemInFolder(filePath);
  return true;
});

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});


