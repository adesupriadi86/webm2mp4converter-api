const express = require("express");
const cors = require("cors");
const multer = require("multer");
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: "*",
  })
);

const upload = multer({ storage: multer.memoryStorage() });

function makeTempFileName(ext = "") {
  const random = Math.random().toString(36).slice(2);
  return path.join(os.tmpdir(), `conv_${Date.now()}_${random}${ext}`);
}

app.get("/", (req, res) => {
  res.send("WebM → MP4 Converter API berjalan.");
});

app.post("/convert", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const originalName = req.file.originalname || "video.webm";
    const baseName = originalName.replace(/\.[^/.]+$/, "");

    const inputPath = makeTempFileName(".webm");
    const outputPath = makeTempFileName(".mp4");

    fs.writeFileSync(inputPath, req.file.buffer);

    const ffmpegArgs = [
      "-y",
      "-i",
      inputPath,
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "28",
      "-movflags",
      "+faststart",
      outputPath,
    ];

    const ff = spawn("ffmpeg", ffmpegArgs);

    ff.stderr.on("data", (data) => {
      console.log("[FFMPEG]", data.toString());
    });

    ff.on("close", (code) => {
      if (code !== 0) {
        console.log("FFmpeg exited with code:", code);
        try { fs.unlinkSync(inputPath); } catch {}
        try { fs.unlinkSync(outputPath); } catch {}
        return res.status(500).json({ error: "FFmpeg failed" });
      }

      res.setHeader("Content-Type", "video/mp4");
      res.setHeader("Content-Disposition", `attachment; filename="${baseName}.mp4"`);

      const fileStream = fs.createReadStream(outputPath);
      fileStream.pipe(res);

      // FIX PENTING — cleanup setelah streaming SELESAI
      fileStream.on("end", () => {
        console.log("Streaming finished:", outputPath);

        setTimeout(() => {
          try {
            fs.unlinkSync(inputPath);
            fs.unlinkSync(outputPath);
            console.log("Temporary files deleted");
          } catch (err) {
            console.log("Cleanup error:", err);
          }
        }, 500); // JEDA AGAR BROWSER SELESAI DOWNLOAD
      });

      fileStream.on("error", (err) => {
        console.log("Stream error:", err);
      });
    });

  } catch (err) {
    console.error("Error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Converter API running on port ${PORT}`);
});
