import type { Dispatch, SetStateAction } from 'react';
import type { Recipe } from './Recipe';
import type { RecipeSource } from './RecipeSource';

export interface MyRecipesPageProps {
  recipeSource: RecipeSource;
  onRecipeSourceChange: Dispatch<SetStateAction<RecipeSource>>;
  onSelectRecipe: (recipe: Recipe) => void;
  onExploreRecipes: () => void;
}
