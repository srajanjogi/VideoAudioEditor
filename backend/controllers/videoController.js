const ffmpeg = require("../utils/ffmpeg");

module.exports = {
  cutVideo: async (req, res) => {
    const { input, start, end, output } = req.body;
    const outputPath = await ffmpeg.cut(input, start, end, output);
    res.json({ success: true, output: outputPath });
  },

  mergeAudio: async (req, res) => {
    const { video, audio, output } = req.body;
    const outputPath = await ffmpeg.merge(video, audio, output);
    res.json({ success: true, output: outputPath });
  },

  splitVideo: async (req, res) => {
    const { input, duration, outputDir } = req.body;
    const files = await ffmpeg.split(input, duration, outputDir);
    res.json({ success: true, outputs: files });
  }
};


