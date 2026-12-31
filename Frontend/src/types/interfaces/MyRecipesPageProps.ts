import type { Recipe } from './Recipe';

export interface MyRecipesPageProps {
  onSelectRecipe: (recipe: Recipe) => void;
  onExploreRecipes: () => void;
}
