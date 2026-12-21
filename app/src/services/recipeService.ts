import { Asset } from 'react-native-image-picker';
import { request } from '../api/api';
import { endpoints } from '../api/endpoints';
import { Recipe } from '../api/types';

export const getRecipes = () => request<Recipe[]>(endpoints.recipes);

export const getRecipe = async (id: number) =>
  (await request<{ recipe: Recipe }>(endpoints.recipe(id))).recipe;

// `signal` permet d'annuler l'envoi (bouton « Arrêter »).
export const createRecipe = async (image: Asset, signal?: AbortSignal) => {
  const form = new FormData();
  form.append('file', {
    uri: image.uri,
    name: image.fileName ?? 'photo.jpg',
    type: image.type ?? 'image/jpeg',
  } as any);

  return request<{ recipe: Recipe }>(endpoints.uploadImage, {
    method: 'POST',
    body: form,
    signal,
  });
};

// Enregistre les champs modifiés d'une recette (PATCH /recipes/:id).
export const updateRecipe = async (
  id: number,
  changes: Partial<
    Pick<Recipe, 'title' | 'description' | 'ingredients' | 'instructions'>
  >,
) =>
  (
    await request<{ recipe: Recipe }>(endpoints.recipe(id), {
      method: 'PATCH',
      body: JSON.stringify(changes),
    })
  ).recipe;

export const deleteRecipe = async (id: number) =>
  await request(endpoints.recipe(id), {
    method: 'DELETE',
  });
