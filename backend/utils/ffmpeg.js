const ffmpeg = require("fluent-ffmpeg");
const fs = require("fs");
const path = require("path");

function ensureDir(targetPath) {
  if (!fs.existsSync(targetPath)) {
    fs.mkdirSync(targetPath, { recursive: true });
  }
}

module.exports = {
  cut: (input, start, end, output) => {
    ensureDir(path.dirname(output));

    return new Promise((resolve, reject) => {
      ffmpeg(input)
        .setStartTime(start)
        .setDuration(end - start)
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
  }
};
