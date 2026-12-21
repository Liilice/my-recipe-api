export type Ingredient = {
  quantity: number;
  mesure: string;
  name: string;
  image_url: string | null;
};

export type Instruction = {
  step: number;
  text: string;
  image_url: string | null;
};

export type Recipe = {
  id: number;
  title: string;
  description: string;
  thumbnail_url: string | null;
  ingredients: Ingredient[];
  instructions: Instruction[];
};
