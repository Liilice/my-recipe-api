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

module.exports = { supabase, uploadImageToSupabase };
