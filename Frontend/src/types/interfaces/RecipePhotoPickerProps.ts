import type { ChosenPhoto } from '../recipe';

export interface RecipePhotoPickerProps {
  hasPhoto: boolean;
  isPublished?: boolean;
  isDisabled?: boolean;
  onChoose: (photo: ChosenPhoto) => void | Promise<void>;
  onRemove: () => void | Promise<void>;
}
