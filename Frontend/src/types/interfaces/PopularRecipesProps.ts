import type { Recipe } from './Recipe';

export interface PopularRecipesProps {
  recipes: Recipe[];
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
  onSelectRecipe?: (recipe: Recipe) => void;
  onViewAll?: () => void;
}
