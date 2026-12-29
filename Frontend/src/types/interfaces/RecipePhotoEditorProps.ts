import type { CommunityRecipeStatus } from '../community';
import type { RecipePhotoResult } from './RecipePhotoResult';

export interface RecipePhotoEditorProps {
  recipeId: string;
  hasPhoto: boolean;
  status: CommunityRecipeStatus;
  onPhotoChange: (photo: RecipePhotoResult) => void;
}
