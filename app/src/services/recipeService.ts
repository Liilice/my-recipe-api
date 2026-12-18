import { request } from "../api/api";
import { endpoints } from "../api/endpoints";
import { Recipe } from "../api/types";

export const getRecipes = async () =>
  (await request<{ recipe: Recipe[] }>(endpoints.recipes));


export const getRecipe = async (id: number) =>
  (await request<{ recipe: Recipe }>(endpoints.recipe(id))).recipe;
