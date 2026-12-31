import { useCallback } from 'react';
import type { DraftPhoto } from '../types/recipe';
import type { ApiResponse } from '../types/interfaces/ApiResponse';
import type { RecipePhotoResult } from '../types/interfaces/RecipePhotoResult';

const sendPhotoRequest = async (path: string, options: RequestInit): Promise<RecipePhotoResult> => {
  const apiResponse = await fetch(path, options);
  const response = await apiResponse.json() as ApiResponse<RecipePhotoResult>;

  if (!apiResponse.ok || !response.data) {
    throw new Error(response.error?.message ?? 'Unable to change this photo.');
  }

  return response.data;
};

// Used by the recipe page and by Add recipe, which adds the photo right after the recipe is saved.
export const useRecipePhotoRequests = () => {
  const savePhoto = useCallback((recipeId: string, photo: DraftPhoto) => {
    const photoPath = `/api/v1/community/recipes/${recipeId}/photo`;

    if (photo.kind === 'file') {
      return sendPhotoRequest(`${photoPath}/upload`, { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: photo.file });
    }

    return sendPhotoRequest(photo.kind === 'tiktok' ? `${photoPath}/tiktok-cover` : photoPath, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(photo.kind === 'tiktok' ? { importId: photo.importId } : { photoUrl: photo.previewUrl }),
    });
  }, []);

  const removePhoto = useCallback((recipeId: string) => sendPhotoRequest(`/api/v1/community/recipes/${recipeId}/photo`, { method: 'DELETE' }), []);

  return { savePhoto, removePhoto };
};
