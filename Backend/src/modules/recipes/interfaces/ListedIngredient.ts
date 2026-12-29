export interface ListedIngredient {
  name: string;
  // The name itself, plus other names TheMealDB gives for the same ingredient.
  names: string[];
}
