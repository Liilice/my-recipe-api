require("dotenv").config();
const Anthropic = require("@anthropic-ai/sdk");
const express = require("express");
const { sendMessage, readImage } = require("./antropic");
const swaggerUi = require("swagger-ui-express");
const swaggerDocument = require("./swagger.json");
const multer = require("multer");
const upload = multer({ storage: multer.memoryStorage() });
const sharp = require("sharp");
const { imageSize } = require("image-size");
const { resizedSize } = require("./resize");
const { supabase, uploadImageToSupabase } = require("./supabase");

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
];

const slugify = (text) =>
  text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "") || "sans_nom";

const cropBox = async (imageBuffer, box, imageWidth, imageHeight) => {
  const left = Math.max(0, Math.round(box.x));
  const top = Math.max(0, Math.round(box.y));
  const right = Math.min(imageWidth, Math.round(box.x + box.width));
  const bottom = Math.min(imageHeight, Math.round(box.y + box.height));
  const width = right - left;
  const height = bottom - top;
  if (width <= 0 || height <= 0) return null;

  return sharp(imageBuffer).extract({ left, top, width, height }).png().toBuffer();
};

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

    if (answer.error) {
      return res.status(400).json({ error: answer.error });
    }

    const recipeSlug = `${slugify(answer.titre)}_${Date.now()}`;
    const targets = [
      {
        part: answer.thumbnail,
        box: answer.thumbnail,
        name: `${recipeSlug}_thumbnail`,
      },
      ...answer.ingredients.map((ingredient, i) => ({
        part: ingredient,
        box: ingredient.photo,
        name: `${recipeSlug}_ingredient_${i + 1}_${slugify(ingredient.name)}`,
      })),
      ...answer.instructions.map((instruction) => ({
        part: instruction,
        box: instruction.photo,
        name: `${recipeSlug}_step_${instruction.step}`,
      })),
    ].filter((target) => target.box);

    for (const { part, box, name } of targets) {
      const buffer = await cropBox(resizedBuffer, box, w, h);
      if (!buffer) continue;
      part.imagePathUrl = await uploadImageToSupabase(
        buffer,
        `${recipeSlug}/${name}.png`
      );
    }

    // Les coordonnées ne servaient qu'au découpage : on les retire de la réponse.
    for (const { box } of targets) {
      delete box.x;
      delete box.y;
      delete box.width;
      delete box.height;
    }
    // Pour les ingrédients et les étapes, seul imagePathUrl est utile.
    for (const part of [...answer.ingredients, ...answer.instructions]) {
      delete part.photo;
    }

    const { data, error } = await supabase.from("recipes").insert({
      title: answer.titre,
      description: answer.description,
      thumbnail_url: answer.thumbnail?.imagePathUrl || null,
      ingredients: answer.ingredients.map((ingredient) => ({
        quantity: ingredient.quantity,
        mesure: ingredient.mesure,
        name: ingredient.name,
        image_url: ingredient.imagePathUrl || null,
      })),
      instructions: answer.instructions.map((instruction) => ({
        step: instruction.step,
        text: instruction.text,
        image_url: instruction.imagePathUrl || null,
      })),
    })
      .select()
      .single();

    if (error) {
      console.error("Insert failed:", error);
      return res
        .status(500)
        .json({ error: "Insert failed", details: error.message });
    }

    res.json({ recipe: data });
  } catch (error) {
    handleError(error, res);
  }
});

app.get("/test", async (req, res) => {
  const { data, error } = await supabase.from("test").select("*");
  if (error) return res.status(400).json({ error: error.message });
  return res.json(data);
});

app.listen(port, () => {
  console.log(`Serveur en écoute sur le port ${port}`);
});
