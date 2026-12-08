const { createClient } = require("@supabase/supabase-js");
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

const BUCKET = "recipe_photo";

// Envoie une image PNG dans le bucket et renvoie son URL publique.
const uploadImageToSupabase = async (imageBuffer, fileName) => {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .upload(fileName, imageBuffer, {
      contentType: "image/png",
      cacheControl: "3600",
      upsert: true,
    });
  if (error) throw error;

  return supabase.storage.from(BUCKET).getPublicUrl(data.path).data.publicUrl;
};

const pathFromPublicUrl = (url) => {
  const marker = `/object/public/${BUCKET}/`;
  const index = url.indexOf(marker);
  return index === -1 ? null : decodeURIComponent(url.slice(index + marker.length));
};

// Supprime du bucket toutes les images d'une recette (thumbnail, ingrédients, étapes).
const deleteRecipeImages = async (recipe) => {
  const urls = [
    recipe.thumbnail_url,
    ...(recipe.ingredients || []).map((ingredient) => ingredient.image_url),
    ...(recipe.instructions || []).map((instruction) => instruction.image_url),
  ];
  const paths = urls.filter(Boolean).map(pathFromPublicUrl).filter(Boolean);
  if (paths.length === 0) return;

  const { error } = await supabase.storage.from(BUCKET).remove(paths);
  if (error) throw error;
};

module.exports = { supabase, uploadImageToSupabase, deleteRecipeImages };
