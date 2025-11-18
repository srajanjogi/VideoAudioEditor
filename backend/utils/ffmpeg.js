const ffmpeg = require("fluent-ffmpeg");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { randomUUID } = require("crypto");

function ensureDir(targetPath) {
  if (!fs.existsSync(targetPath)) {
    fs.mkdirSync(targetPath, { recursive: true });
  }
}

function createTempDir() {
  const dir = path.join(os.tmpdir(), "video-editor", randomUUID());
  ensureDir(dir);
  return dir;
}

function cleanupDir(dir) {
  if (!dir) return;
  fs.rm(dir, { recursive: true, force: true }, () => {});
}

module.exports = {
  cut: (input, start, end, output) => {
    ensureDir(path.dirname(output));

    return new Promise((resolve, reject) => {
      if (typeof start !== "number") {
        reject(new Error("Start time must be provided"));
        return;
      }

      const durationProvided = typeof end === "number";
      if (durationProvided && end <= start) {
        reject(new Error("End time must be greater than start time"));
        return;
      }

      const command = ffmpeg(input).setStartTime(start);

      if (durationProvided) {
        command.setDuration(end - start);
      }

      command
        .output(output)
        .on("end", () => resolve(output))
        .on("error", reject)
        .run();
    });
  },

  merge: (video, audio, output) => {
    ensureDir(path.dirname(output));

    return new Promise((resolve, reject) => {
      ffmpeg()
        .addInput(video)
        .addInput(audio)
        .outputOptions(["-shortest", "-c:v copy", "-c:a aac"])
        .save(output)
        .on("end", () => resolve(output))
        .on("error", reject);
    });
  },

  split: (input, duration, outputDir) => {
    ensureDir(outputDir);

    return new Promise((resolve, reject) => {
      let generatedFiles = [];

      ffmpeg(input)
        .output(path.join(outputDir, "%03d_part.mp4"))
        .outputOptions([
          `-segment_time ${duration}`,
          "-f segment",
          "-reset_timestamps 1",
          "-c copy"
        ])
        .on("filenames", (filenames) => {
          generatedFiles = filenames.map((file) => path.join(outputDir, file));
        })
        .on("end", () => resolve(generatedFiles))
        .on("error", reject)
        .run();
    });
  },

  concat: (inputs, output) => {
    ensureDir(path.dirname(output));

    if (!inputs || inputs.length === 0) {
      return Promise.reject(new Error("No inputs provided for concatenation"));
    }

    const tempDir = createTempDir();
    const listFile = path.join(tempDir, "inputs.txt");
    const fileList = inputs
      .map((file) => `file '${file.replace(/'/g, "'\\''")}'`)
      .join("\n");

    fs.writeFileSync(listFile, fileList);

    return new Promise((resolve, reject) => {
      ffmpeg()
        .input(listFile)
        .inputOptions(["-f concat", "-safe 0"])
        .outputOptions(["-c:v libx264", "-c:a aac"])
        .save(output)
        .on("end", () => {
          cleanupDir(tempDir);
          resolve(output);
        })
        .on("error", (error) => {
          cleanupDir(tempDir);
          reject(error);
        });
    });
  },

  getDuration: (input) => {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(input, (error, metadata) => {
        if (error) {
          reject(error);
          return;
        }

        const duration = metadata?.format?.duration ?? 0;
        resolve(duration);
      });
    });
  }
};


