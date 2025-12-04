const express = require("express");
const fs = require("fs");
const path = require("path");
const app = express();

const PORT = 5000;

let latestScreenshot = null;
let latestTimestamp = null;

app.use(express.json({ limit: "10mb" }));
app.use((req, res, next) => {
  console.log(`${new Date().toLocaleTimeString()} ${req.method} ${req.path}`);
  next();
});

app.use("/screenshots", express.static("screenshots"));

app.get("/", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
        <title>Screenshot Receiver</title>
        <style>
            body { font-family: Arial, sans-serif; text-align: center; background-color: #282c34; color: white; margin: 0; padding: 20px; }
            h1 { color: #61dafb; }
            img { max-width: 90%; max-height: 70vh; border: 3px solid #61dafb; border-radius: 8px; margin-top: 20px; background-color: #3d4450; }
            p { font-size: 1.2em; }
            .no-image { color: #999; }
        </style>
    </head>
    <body>
        <h1>Live Screenshot Feed</h1>
        <p id="timestamp">Waiting for a screenshot...</p>
        <div id="image-container">
            <p class="no-image">No image received yet.</p>
        </div>

        <script>
            async function fetchScreenshot() {
                try {
                    const response = await fetch('/latest-screenshot');
                    const data = await response.json();

                    const imageContainer = document.getElementById('image-container');
                    const timestampElement = document.getElementById('timestamp');

                    if (data.screenshot && data.timestamp) {
                        imageContainer.innerHTML = '<img src="data:image/png;base64,' + data.screenshot + '" alt="Latest Screenshot">';
                        timestampElement.textContent = 'Last updated: ' + data.timestamp;
                    } else {
                        imageContainer.innerHTML = '<p class="no-image">No image received yet.</p>';
                        timestampElement.textContent = 'Waiting for a screenshot...';
                    }
                } catch (error) {
                    console.error('Error fetching screenshot:', error);
                }
            }

            // Fetch the screenshot every 5 seconds
            setInterval(fetchScreenshot, 5000);
            // Fetch immediately on page load
            fetchScreenshot();
        </script>
    </body>
    </html>
    `);
});

app.get("/latest-screenshot", (req, res) => {
  res.json({ screenshot: latestScreenshot, timestamp: latestTimestamp });
});

app.post("/upload", (req, res) => {
  console.log("Screenshot upload received");

  try {
    const imageBase64 = req.body.image;
    if (!imageBase64) {
      console.log(" No image data");
      return res.status(400).json({ error: "No image data" });
    }

    console.log(`Image size: ${imageBase64.length} chars`);

    latestScreenshot = imageBase64;
    latestTimestamp = new Date().toLocaleString();

    const imageBuffer = Buffer.from(imageBase64, "base64");
    console.log(`Buffer size: ${imageBuffer.length} bytes`);

    const screenshotsDir = path.join(__dirname, "screenshots");
    console.log(`Saving to: ${screenshotsDir}`);

    if (!fs.existsSync(screenshotsDir)) {
      fs.mkdirSync(screenshotsDir, { recursive: true });
      console.log("Created screenshots directory");
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `screenshot_${timestamp}.png`;
    const filepath = path.join(screenshotsDir, filename);

    fs.writeFileSync(filepath, imageBuffer);
    console.log(` SAVED: ${filename} (${imageBuffer.length} bytes)`);

    res.json({ success: true, filename });
  } catch (error) {
    console.error("Error saving screenshot:", error.message);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log("Server running at http://0.0.0.0:" + PORT);
  console.log("Expose this port with ngrok to make it public.");
  console.log(`Screenshots viewable at http://localhost:${PORT}/screenshots`);
  console.log(`Live feed at http://localhost:${PORT}/`);
});
