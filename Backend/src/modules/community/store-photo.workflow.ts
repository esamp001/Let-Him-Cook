import { randomUUID } from 'node:crypto';
import { buildPhotoFileKey, buildRecipePhotoUrl } from '../../back-end-helpers/recipe-photo.helpers.js';
import { saveRecipePhoto } from './community.repository.js';
import type { RecipePhotoResult } from './interfaces/RecipePhotoResult.js';
import { deletePhotoFile, savePhotoFile } from './photo-storage.client.js';

// Uploads and TikTok covers are stored the same way: the new file first, then the recipe, then the old file is deleted.
export const storeRecipePhoto = async (recipeId: string, photo: Buffer, isTikTokCover: boolean): Promise<RecipePhotoResult> => {
  const versionId = randomUUID();
  const fileKey = buildPhotoFileKey(recipeId, versionId);
  await savePhotoFile(fileKey, photo);

  try {
    const { photoResult, oldFileKey } = await saveRecipePhoto(recipeId, buildRecipePhotoUrl(recipeId, versionId), fileKey, isTikTokCover);
    if (oldFileKey) await deletePhotoFile(oldFileKey);

    return photoResult;
  } catch (error) {
    // No recipe uses the new file.
    await deletePhotoFile(fileKey);
    throw error;
  }
};
