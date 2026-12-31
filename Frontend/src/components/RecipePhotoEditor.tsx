import { message } from 'antd';
import { useRecipePhotoRequests } from '../hooks/useRecipePhotoRequests';
import type { ChosenPhoto } from '../types/recipe';
import type { RecipePhotoEditorProps } from '../types/interfaces/RecipePhotoEditorProps';
import type { RecipePhotoResult } from '../types/interfaces/RecipePhotoResult';
import { RecipePhotoPicker } from './RecipePhotoPicker';

export const RecipePhotoEditor = ({ recipeId, hasPhoto, status, onPhotoChange }: RecipePhotoEditorProps) => {
  const { savePhoto, removePhoto } = useRecipePhotoRequests();

  const showResult = (photo: RecipePhotoResult) => {
    onPhotoChange(photo);
    message.success(photo.status === status ? 'Photo updated.' : 'Photo updated. A moderator will review the recipe before others can see it again.');
  };

  const changePhoto = async (photo: ChosenPhoto) => {
    try {
      showResult(await savePhoto(recipeId, photo));
    } finally {
      // The saved photo has its own address, so the preview is no longer needed.
      if (photo.kind === 'file') URL.revokeObjectURL(photo.previewUrl);
    }
  };

  return (
    <RecipePhotoPicker
      hasPhoto={hasPhoto}
      isPublished={status === 'published'}
      onChoose={changePhoto}
      onRemove={async () => showResult(await removePhoto(recipeId))}
    />
  );
};
