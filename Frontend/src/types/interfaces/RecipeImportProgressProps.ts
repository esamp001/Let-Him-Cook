import type { RecipeImportStage } from '../recipe';

export interface RecipeImportProgressProps {
  stage: RecipeImportStage;
  hasLinkImport: boolean;
  onCancel: () => void;
}
