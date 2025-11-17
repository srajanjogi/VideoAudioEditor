const { contextBridge, ipcRenderer } = require("electron");

const openFile = (filters) => {
  return ipcRenderer.invoke("dialog:open-file", {
    filters,
    allowMultiple: false
  });
};

contextBridge.exposeInMainWorld("mediaAPI", {
  openVideoFile: async () => {
    const paths = await openFile([
      { name: "Video Files", extensions: ["mp4", "mov", "mkv", "avi"] }
    ]);
    return paths?.[0] ?? null;
  },
  openAudioFile: async () => {
    const paths = await openFile([
      { name: "Audio Files", extensions: ["mp3", "wav", "aac", "flac"] }
    ]);
    return paths?.[0] ?? null;
  },
  toFileUrl: (filePath) => ipcRenderer.invoke("path:to-file-url", filePath),
  mergeAudioIntoVideo: (payload) => ipcRenderer.invoke("media:merge-audio", payload),
  cutVideo: (payload) => ipcRenderer.invoke("media:cut", payload),
  splitVideo: (payload) => ipcRenderer.invoke("media:split", payload),
  insertClip: (payload) => ipcRenderer.invoke("media:insert-video", payload),
  revealInFolder: (filePath) => ipcRenderer.invoke("shell:reveal-in-folder", filePath)
});
