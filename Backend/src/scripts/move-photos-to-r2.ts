import { randomUUID } from 'node:crypto';
import { buildPhotoFileKey } from '../back-end-helpers/recipe-photo.helpers.js';
import { db } from '../database/knex.js';
import { findUploadedPhoto, listRecipeIdsWithDatabasePhotos, savePhotoFileKey } from '../modules/community/community.repository.js';
import { deletePhotoFile, readPhotoFile, savePhotoFile } from '../modules/community/photo-storage.client.js';

// Copies photos from PostgreSQL to R2. It skips photos that are already copied, so it can safely run again.
const movePhotos = async (): Promise<void> => {
  const recipeIds = await listRecipeIdsWithDatabasePhotos();
  let movedCount = 0;

  for (const recipeId of recipeIds) {
    const photo = (await findUploadedPhoto(recipeId))?.photo;
    if (!photo) continue;

    const fileKey = buildPhotoFileKey(recipeId, randomUUID());
    await savePhotoFile(fileKey, photo);

    if (!(await readPhotoFile(fileKey))?.equals(photo)) {
      throw new Error(`The copy of the photo for recipe ${recipeId} does not match. Nothing was changed for it.`);
    }

    // The owner may have changed or removed the photo during the copy.
    if (await savePhotoFileKey(recipeId, fileKey)) movedCount += 1;
    else await deletePhotoFile(fileKey);
  }

  console.info(`Copied ${movedCount} of ${recipeIds.length} photos to R2.`);
};

try {
  await movePhotos();
} catch (error) {
  console.error('Moving photos stopped. Fix the problem, then run it again.', error);
  process.exitCode = 1;
} finally {
  await db.destroy();
}
