export type Recipe = {
  jour: string; 
  date: string;
  name: string;
  description: string;
  prix: number; 
  image: string;
  cta: [string, string];
};

export const recipes: Recipe[] = [
  {
    jour: "Mardi 22 décembre",
    date: "2026-12-22",
    name: "Riz au porc braisé",
    description:
      "Porc mijoté à la sauce soja et aux épices, servi sur du riz blanc, avec des brocolis.",
    prix: 9,
    image: "https://tulinhduong.com/wp-content/uploads/2022/12/Lou_Rou_FAn_01.jpeg",
    cta: ["Chaud !", "Pas cette fois"],
  },
  {
    jour: "Jeudi 24 décembre",
    date: "2026-12-24",
    name: "Curry japonais au poulet",
    description:
      "Poulet, pommes de terre et carottes dans une sauce curry douce, servi avec du riz.",
    prix: 9,
    image: "https://blog.lemarchejaponais.fr/images/recette-curry-japonais-poulet_882.jpeg",
    cta: ["Chaud !", "Pas cette fois"],
  },
];
