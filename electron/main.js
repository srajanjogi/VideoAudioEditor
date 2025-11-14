const { app, BrowserWindow, ipcMain, dialog, shell } = require("electron");
const path = require("path");
const fs = require("fs");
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
