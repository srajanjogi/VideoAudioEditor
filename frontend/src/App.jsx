import { useState } from "react";
import "./App.css";

const mediaAPI = typeof window !== "undefined" ? window.mediaAPI : undefined;

function App() {
  const [videoPath, setVideoPath] = useState(null);
  const [videoUrl, setVideoUrl] = useState(null);
  const [audioPath, setAudioPath] = useState(null);
  const [segmentDuration, setSegmentDuration] = useState(10);
  const [splitOutputs, setSplitOutputs] = useState([]);
  const [cutResult, setCutResult] = useState(null);
  const [mergeResult, setMergeResult] = useState(null);
  const [insertClipPath, setInsertClipPath] = useState(null);
  const [insertBaseRange, setInsertBaseRange] = useState({ start: 5, end: 10 });
  const [insertClipRange, setInsertClipRange] = useState({ start: 0, end: 5 });
  const [insertResult, setInsertResult] = useState(null);
  const [status, setStatus] = useState("");
  const [cutTimes, setCutTimes] = useState({ start: 0, end: 5 });

  const ready = Boolean(mediaAPI);

  const ensureMediaApi = () => {
    if (!ready) {
      alert("Run inside Electron to access media features.");
      return false;
    }
    return true;
  };

  const pickVideo = async () => {
    if (!ensureMediaApi()) return;

    const pickedPath = await mediaAPI.openVideoFile();
    if (pickedPath) {
      setVideoPath(pickedPath);
      const url = await mediaAPI.toFileUrl(pickedPath);
      setVideoUrl(url);
      setStatus(`Loaded video: ${pickedPath}`);
    }
  };

  const pickAudio = async () => {
    if (!ensureMediaApi()) return;

    const pickedPath = await mediaAPI.openAudioFile();
    if (pickedPath) {
      setAudioPath(pickedPath);
      setStatus(`Loaded audio: ${pickedPath}`);
    }
  };

  const pickInsertClip = async () => {
    if (!ensureMediaApi()) return;

    const pickedPath = await mediaAPI.openVideoFile();
    if (pickedPath) {
      setInsertClipPath(pickedPath);
      setStatus(`Insert clip ready: ${pickedPath}`);
    }
  };

  const mergeAudio = async () => {
    if (!ensureMediaApi() || !videoPath || !audioPath) {
      setStatus("Pick both video and audio files before merging.");
      return;
    }

    try {
      setStatus("Merging audio...");
      const { outputPath } = await mediaAPI.mergeAudioIntoVideo({
        videoPath,
        audioPath
      });
      setMergeResult(outputPath);
      setStatus(`Merged! Output saved to ${outputPath}`);
    } catch (error) {
      setStatus(`Failed to merge: ${error.message}`);
    }
  };

  const splitVideo = async () => {
    if (!ensureMediaApi() || !videoPath) {
      setStatus("Pick a video file before splitting.");
      return;
    }

    try {
      setStatus("Splitting video...");
      const { outputs } = await mediaAPI.splitVideo({
        inputPath: videoPath,
        segmentDuration: Number(segmentDuration)
      });
      setSplitOutputs(outputs);
      setStatus(`Split finished! Created ${outputs.length} clips.`);
    } catch (error) {
      setStatus(`Failed to split video: ${error.message}`);
    }
  };

  const cutVideo = async () => {
    if (!ensureMediaApi() || !videoPath) {
      setStatus("Pick a video file before cutting.");
      return;
    }

    const startTime = Number(cutTimes.start);
    const endTime = Number(cutTimes.end);

    if (Number.isNaN(startTime) || Number.isNaN(endTime) || endTime <= startTime) {
      setStatus("Provide valid start and end times (end > start).");
      return;
    }

    try {
      setStatus("Cutting clip...");
      const { outputPath } = await mediaAPI.cutVideo({
        inputPath: videoPath,
        start: startTime,
        end: endTime
      });
      setCutResult(outputPath);
      setStatus(`Cut finished! Output saved to ${outputPath}`);
    } catch (error) {
      setStatus(`Failed to cut video: ${error.message}`);
    }
  };

  const revealFile = async (filePath) => {
    if (!ensureMediaApi() || !filePath) return;
    await mediaAPI.revealInFolder(filePath);
  };

  const insertClip = async () => {
    if (!ensureMediaApi() || !videoPath) {
      setStatus("Pick a base video first.");
      return;
    }

    if (!insertClipPath) {
      setStatus("Pick the clip you want to insert.");
      return;
    }

    const baseStart = Number(insertBaseRange.start);
    const baseEnd = Number(insertBaseRange.end);
    if (
      Number.isNaN(baseStart) ||
      Number.isNaN(baseEnd) ||
      baseStart < 0 ||
      baseEnd <= baseStart
    ) {
      setStatus("Provide valid base start/end times (end > start).");
      return;
    }

    const clipStart = Number(insertClipRange.start);
    const clipEnd = Number(insertClipRange.end);
    if (
      Number.isNaN(clipStart) ||
      Number.isNaN(clipEnd) ||
      clipStart < 0 ||
      clipEnd <= clipStart
    ) {
      setStatus("Provide valid insert clip start/end times (end > start).");
      return;
    }

    try {
      setStatus("Inserting clip...");
      const { outputPath } = await mediaAPI.insertClip({
        basePath: videoPath,
        insertPath: insertClipPath,
        baseStart,
        baseEnd,
        clipStart,
        clipEnd
      });
      setInsertResult(outputPath);
      setStatus(`Inserted clip successfully! Saved to ${outputPath}`);
    } catch (error) {
      setStatus(`Failed to insert clip: ${error.message}`);
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Electron Video Editor</h1>
        <p className="tagline">
          Craft quick edits, layer audio, and splice clips without leaving your desktop.
        </p>
        {!ready && (
          <p className="warning">
            Open the project via Electron to unlock file system access.
          </p>
        )}
      </header>

      <section className="panel">
        <h2>1. Load Media</h2>
        <div className="buttons-row">
          <button onClick={pickVideo}>Pick Video</button>
          {videoPath && <span className="path-label">{videoPath}</span>}
        </div>
        <div className="buttons-row">
          <button onClick={pickAudio}>Pick Audio</button>
          {audioPath && <span className="path-label">{audioPath}</span>}
        </div>
        {videoUrl && (
          <video className="preview" src={videoUrl} controls />
        )}
      </section>

      <section className="panel">
        <h2>2. Merge Audio Into Video</h2>
        <button onClick={mergeAudio} disabled={!videoPath || !audioPath}>
          Merge Audio Track
        </button>
        {mergeResult && (
          <div className="result-row">
            <span>{mergeResult}</span>
            <button onClick={() => revealFile(mergeResult)}>Show in folder</button>
          </div>
        )}
      </section>

      <section className="panel">
        <h2 >3. Cut Clip</h2>
        <div className="inputs-row">
          <label>
            Start (seconds)
            <input
              type="number"
              value={cutTimes.start}
              min="0"
              step="0.1"
              onChange={(event) =>
                setCutTimes((prev) => ({ ...prev, start: event.target.value }))
              }
            />
          </label>
          <label>
            End (seconds)
            <input
              type="number"
              value={cutTimes.end}
              min="0"
              step="0.1"
              onChange={(event) =>
                setCutTimes((prev) => ({ ...prev, end: event.target.value }))
              }
            />
          </label>
          <button onClick={cutVideo} disabled={!videoPath}>
            Cut Clip
          </button>
        </div>
        {cutResult && (
          <div className="result-row">
            <span>{cutResult}</span>
            <button onClick={() => revealFile(cutResult)}>Show in folder</button>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>4. Split Video Into Segments</h2>
        <div className="inputs-row">
          <label>
            Segment length (seconds)
            <input
              type="number"
              min="1"
              value={segmentDuration}
              onChange={(event) => setSegmentDuration(event.target.value)}
            />
          </label>
          <button onClick={splitVideo} disabled={!videoPath}>
            Split Video
          </button>
        </div>
        {splitOutputs.length > 0 && (
          <ul className="outputs-list">
            {splitOutputs.map((file) => (
              <li key={file}>
                <span>{file}</span>
                <button onClick={() => revealFile(file)}>Show in folder</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <h2>5. Insert Clip Into Video</h2>
        <p className="description">
          Split the base video at a specific timestamp and stitch another clip between the segments.
        </p>
        <div className="buttons-row">
          <button onClick={pickInsertClip}>Pick Clip To Insert</button>
          {insertClipPath && <span className="path-label">{insertClipPath}</span>}
        </div>
        <div className="inputs-row">
          <label>
            Base start (seconds)
            <input
              type="number"
              min="0"
              step="0.1"
              value={insertBaseRange.start}
              onChange={(event) =>
                setInsertBaseRange((prev) => ({
                  ...prev,
                  start: event.target.value
                }))
              }
            />
          </label>
          <label>
            Base end (seconds)
            <input
              type="number"
              min="0"
              step="0.1"
              value={insertBaseRange.end}
              onChange={(event) =>
                setInsertBaseRange((prev) => ({
                  ...prev,
                  end: event.target.value
                }))
              }
            />
          </label>
        </div>
        <div className="inputs-row">
          <label>
            Insert clip start (seconds)
            <input
              type="number"
              min="0"
              step="0.1"
              value={insertClipRange.start}
              onChange={(event) =>
                setInsertClipRange((prev) => ({
                  ...prev,
                  start: event.target.value
                }))
              }
            />
          </label>
          <label>
            Insert clip end (seconds)
            <input
              type="number"
              min="0"
              step="0.1"
              value={insertClipRange.end}
              onChange={(event) =>
                setInsertClipRange((prev) => ({
                  ...prev,
                  end: event.target.value
                }))
              }
            />
          </label>
          <button onClick={insertClip} disabled={!videoPath || !insertClipPath}>
            Insert Clip
          </button>
        </div>
        {insertResult && (
          <div className="result-row">
            <span>{insertResult}</span>
            <button onClick={() => revealFile(insertResult)}>Show in folder</button>
          </div>
        )}
      </section>

      <footer className="status-bar">
        <strong>Status:</strong> {status || "Idle"}
      </footer>
    </div>
  );
}

export default App;
