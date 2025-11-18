const express = require("express");
const app = express();
app.use(express.json());

const video = require("./controllers/videoController");

app.post("/cut", video.cutVideo);
app.post("/merge", video.mergeAudio);
app.post("/split", video.splitVideo);

app.listen(5000, () => console.log("Backend running on 5000"));


