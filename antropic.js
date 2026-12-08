const Anthropic = require("@anthropic-ai/sdk");

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

const sendMessage = async (question) => {
  const response = await anthropic.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 1024,
    messages: [{ role: "user", content: question }],
  });

  return response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("");
};

const boxSchema = {
  type: "object",
  properties: {
    x: { type: "number" },
    y: { type: "number" },
    width: { type: "number" },
    height: { type: "number" },
  },
  required: ["x", "y", "width", "height"],
  additionalProperties: false,
};

const optionalBox = (description) => ({
  anyOf: [boxSchema, { type: "null" }],
  description,
});

const readImage = async (imageBase64, mediaType, width, height) => {
  const response = await anthropic.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 4096,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image",
            source: {
              type: "base64",
              media_type: mediaType,
              data: imageBase64,
            },
            transformations: { oversized_image: "error" },
          },
          {
            type: "text",
            text: `Identifie la recette du plat sur cette image et rédige-la en français. Si l'image ne montre pas de plat, renseigne le champ "error" et laisse les autres champs vides.

L'image fait ${width} × ${height} pixels. Repère les photos présentes dans l'image et associe-les à la recette :
- "thumbnail" : la photo qui montre le plat terminé, à utiliser comme miniature de la recette ;
- "photo" de chaque ingrédient : la photo qui montre cet ingrédient ;
- "photo" de chaque instruction : la photo qui illustre cette étape.
Pour chaque photo :
- "x" et "y" : la position du coin en haut à gauche de la photo, en pixels, mesurée depuis le coin en haut à gauche de l'image ;
- "width" et "height" : la largeur et la hauteur de la photo, en pixels.
Les coordonnées doivent correspondre à l'image telle que tu la reçois et rester dans ses limites (x + width ≤ ${width}, y + height ≤ ${height}). Le rectangle doit coller au bord de la photo. Si aucune photo ne correspond, mets null. N'invente pas de photo.`,
          },
        ],
      },
    ],
    output_config: {
      format: {
        type: "json_schema",
        schema: {
          type: "object",
          properties: {
            error: {
              type: ["string", "null"],
              description:
                "Message d'erreur si aucun plat n'est identifiable, sinon null",
            },
            titre: { type: "string" },
            description: { type: "string" },
            thumbnail: optionalBox("Photo du plat terminé, sinon null"),
            ingredients: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  quantity: { type: "number" },
                  mesure: { type: "string" },
                  name: { type: "string" },
                  photo: optionalBox("Photo de l'ingrédient, sinon null"),
                },
                required: ["quantity", "mesure", "name", "photo"],
                additionalProperties: false,
              },
            },
            instructions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  step: { type: "number" },
                  text: { type: "string" },
                  photo: optionalBox("Photo de l'étape, sinon null"),
                },
                required: ["step", "text", "photo"],
                additionalProperties: false,
              },
            },
          },
          required: [
            "error",
            "titre",
            "description",
            "thumbnail",
            "ingredients",
            "instructions",
          ],
          additionalProperties: false,
        },
      },
    },
  });
  const rawText = response.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("");

  return JSON.parse(rawText);
};

module.exports = { sendMessage, readImage };
