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
const {
  supabase,
  uploadImageToSupabase,
  deleteRecipeImages,
} = require("./supabase");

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

  return sharp(imageBuffer)
    .extract({ left, top, width, height })
    .png()
    .toBuffer();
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

    const { data, error } = await supabase
      .from("recipes")
      .insert({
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

app.get("/recipes", async (req, res) => {
  const { data, error } = await supabase.from("recipes").select("*");
  if (error) return res.status(400).json({ error: error.message });
  return res.json(data);
});

app.get("/recipes/:id", async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase
    .from("recipes")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    console.error("Select failed:", error);
    return res
      .status(400)
      .json({ error: "Select failed", details: error.message });
  }
  if (!data) {
    return res.status(404).json({ error: "Recette non trouvée." });
  }
  res.json({ recipe: data });
});

app.delete("/recipes/:id", async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase
    .from("recipes")
    .delete()
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) {
    console.error("Delete failed:", error);
    return res
      .status(400)
      .json({ error: "Delete failed", details: error.message });
  }
  if (!data) {
    return res.status(404).json({ error: "Recette non trouvée." });
  }

  try {
    await deleteRecipeImages(data);
  } catch (storageError) {
    console.error("Image cleanup failed:", storageError);
  }

  res.json({ recipe: data });
});

// Champs modifiables et leur type attendu. Les autres (id, thumbnail_url,
// image_url…) sont gérés par le serveur et ne peuvent pas être modifiés ici.
const EDITABLE_FIELDS = {
  title: "string",
  description: "string",
  ingredients: "array",
  instructions: "array",
};
const EDITABLE_ITEM_FIELDS = {
  ingredients: { quantity: "number", mesure: "string", name: "string" },
  instructions: { text: "string" },
};

const pickFields = (body, allowed) => {
  const changes = {};
  for (const [field, type] of Object.entries(allowed)) {
    if (!(field in body)) continue;
    const value = body[field];
    const valid =
      type === "array" ? Array.isArray(value) : typeof value === type;
    if (!valid) {
      return { error: `Le champ '${field}' doit être de type ${type}` };
    }
    changes[field] = value;
  }
  if (Object.keys(changes).length === 0) {
    return {
      error: `Aucun champ à modifier. Champs acceptés : ${Object.keys(
        allowed
      ).join(", ")}`,
    };
  }
  return { changes };
};

// Enregistre "changes" sur la recette "id" et répond avec la recette à jour.
const updateRecipe = async (id, changes, res) => {
  const { data, error } = await supabase
    .from("recipes")
    .update(changes)
    .eq("id", id)
    .select()
    .maybeSingle();

  if (error) {
    console.error("Update failed:", error);
    return res
      .status(400)
      .json({ error: "Update failed", details: error.message });
  }
  if (!data) {
    return res.status(404).json({ error: "Recette non trouvée." });
  }
  res.json({ recipe: data });
};

// Modifie les champs principaux d'une recette.
app.patch("/recipes/:id", async (req, res) => {
  const { changes, error } = pickFields(req.body || {}, EDITABLE_FIELDS);
  if (error) return res.status(400).json({ error });

  await updateRecipe(req.params.id, changes, res);
});

app.patch("/recipes/:id/:section/:position", async (req, res) => {
  const { id, section, position } = req.params;

  const allowed = EDITABLE_ITEM_FIELDS[section];
  if (!allowed) {
    return res.status(404).json({
      error: `Section inconnue : ${section}. Sections acceptées : ${Object.keys(
        EDITABLE_ITEM_FIELDS
      ).join(", ")}`,
    });
  }
  const index = Number(position) - 1;
  if (!Number.isInteger(index) || index < 0) {
    return res
      .status(400)
      .json({ error: "La position doit être un entier à partir de 1" });
  }
  const { changes, error: bodyError } = pickFields(req.body || {}, allowed);
  if (bodyError) return res.status(400).json({ error: bodyError });

  const { data: recipe, error } = await supabase
    .from("recipes")
    .select(section)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("Select failed:", error);
    return res
      .status(400)
      .json({ error: "Select failed", details: error.message });
  }
  if (!recipe) {
    return res.status(404).json({ error: "Recette non trouvée." });
  }

  const items = recipe[section] || [];
  if (index >= items.length) {
    return res.status(404).json({
      error: `Position ${position} introuvable : la recette a ${items.length} élément(s) dans ${section}.`,
    });
  }
  items[index] = { ...items[index], ...changes };

  await updateRecipe(id, { [section]: items }, res);
});

app.post("/resa", async (req, res) => {
  const { date, nom } = req.body || {};
  if (!date || !nom) {
    return res.status(400).json({ error: "Champs requis : date et nom" });
  }

  try {
    const { data: existing, error: selectError } = await supabase
      .from("resa")
      .select("*")
      .eq("date", date)
      .maybeSingle();

    if (selectError) {
      console.error("Select failed:", selectError);
      return res
        .status(500)
        .json({ error: "Select failed", details: selectError.message });
    }

    const query = existing
      ? supabase
          .from("resa")
          .update({
            nom: [...(existing.nom || []), nom],
            couvert: (existing.couvert || 0) + 1,
          })
          .eq("date", date)
      : supabase.from("resa").insert({
          date,
          nom: [nom],
          couvert: 1,
        });

    const { data, error } = await query.select().single();

    if (error) {
      console.error("Save failed:", error);
      return res
        .status(500)
        .json({ error: "Save failed", details: error.message });
    }

    res.status(existing ? 200 : 201).json({ resa: data });
  } catch (error) {
    handleError(error, res);
  }
});

app.listen(port, () => {
  console.log(`Serveur en écoute sur le port ${port}`);
});
