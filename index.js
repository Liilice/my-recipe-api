require("dotenv").config();
const Anthropic = require("@anthropic-ai/sdk");
const { createClient } = require("@supabase/supabase-js");
const express = require("express");
const { sendMessage, readImage } = require("./antropic");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("./swagger.json");
const multer = require("multer");
const upload = multer({ storage: multer.memoryStorage() });
const sharp = require("sharp");
const { imageSize } = require("image-size");
const { resizedSize } = require("./resize");

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
];

const handleError = (error, res) => {
  console.error(error);
  if (error instanceof Anthropic.RateLimitError) {
    res.status(429).json({ error: "Rate limit exceeded" });
  } else if (error instanceof Anthropic.APIError) {
    res
      .status(error.status || 500)
      .json({ error: "API Error", details: error.message });
  } else {
    res.status(500).json({ error: "Unexpected error" });
  }
};

const app = express();
const port = 3000;

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

app.use(express.json());
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocument));

app.get("/", (req, res) => {
  res.send("Hello World MY RECIPE API!");
});

app.post("/ask-claude", async (req, res) => {
  const question = req.body?.question;
  if (!question) {
    return res.status(400).json({ error: "Le champ 'question' est requis" });
  }

  try {
    const answer = await sendMessage(question);
    res.json({ answer });
  } catch (error) {
    handleError(error, res);
  }
});

app.post("/upload-image", upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }
  if (!ALLOWED_IMAGE_TYPES.includes(req.file.mimetype)) {
    res.status(400).json({ error: `Type non supporté: ${req.file.mimetype}` });
    return;
  }

  try {
    const { width, height } = imageSize(req.file.buffer);

    const [w, h] = resizedSize(width, height);
    const resizedBuffer = await sharp(req.file.buffer)
      .resize({
        width: w,
        height: h,
      })
      .toBuffer();
    const resizeImage = resizedBuffer.toString("base64");
    const answer = await readImage(resizeImage, req.file.mimetype, w, h);

    const rects = answer.photos
      .map(
        (photo) =>
          `<rect
          x="${photo.x}"
          y="${photo.y}"
          width="${photo.width}"
          height="${photo.height}"
          fill="none"
          stroke="red"
          stroke-width="4"
        />`
      )
      .join("");

    const svg = `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">${rects}</svg>`;

    await sharp(resizedBuffer)
      .composite([{ input: Buffer.from(svg) }])
      .toFile("debug-rectangles.png");

    res.json({ answer });
  } catch (error) {
    handleError(error, res);
  }
});

app.get('/test', async (req, res) => {
  const { data, error } = await supabase.from('test').select('*');
  if (error) return res.status(400).json({ error: error.message });
  return res.json(data);
});

app.listen(port, () => {
  console.log(`Serveur en écoute sur le port ${port}`);
});
