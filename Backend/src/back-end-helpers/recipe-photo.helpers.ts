const jpegSignature = Buffer.from([0xff, 0xd8, 0xff]);
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

/**
 * Name: getPhotoType.
 * Returns: The picture's content type, or null when it is not a JPEG, PNG, or WebP file.
 * Parameters: photo, the file's bytes.
 * Description: Reads the type from the first bytes, because the type another site sends can be wrong.
 */
export const getPhotoType = (photo: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null => {
  if (photo.subarray(0, jpegSignature.length).equals(jpegSignature)) return 'image/jpeg';
  if (photo.subarray(0, pngSignature.length).equals(pngSignature)) return 'image/png';

  return photo.toString('latin1', 0, 4) === 'RIFF' && photo.toString('latin1', 8, 12) === 'WEBP' ? 'image/webp' : null;
};

/**
 * Name: isJpegPhoto.
 * Returns: True when the uploaded body is a JPEG file.
 * Parameters: body, the raw request body, which is only a Buffer when the request was sent as image/jpeg.
 * Description: Checks the first bytes of the file, because the content type alone can be faked.
 */
export const isJpegPhoto = (body: unknown): body is Buffer => {
  return Buffer.isBuffer(body) && getPhotoType(body) === 'image/jpeg';
};

/**
 * Name: buildRecipePhotoUrl.
 * Returns: The same-site address of a recipe's uploaded photo.
 * Parameters: recipeId, the community recipe ID; versionId, a new value for each upload.
 * Description: The version makes browsers load a replaced photo instead of showing their saved copy.
 */
export const buildRecipePhotoUrl = (recipeId: string, versionId: string): string => {
  return `/api/v1/community/recipes/${recipeId}/photo?v=${versionId}`;
};

/**
 * Name: buildPhotoFileKey.
 * Returns: The photo's file name in R2.
 * Parameters: recipeId, the community recipe ID; versionId, a new value for each upload.
 * Description: Every upload gets its own file, so a failed upload never damages the current photo.
 */
export const buildPhotoFileKey = (recipeId: string, versionId: string): string => `recipes/${recipeId}/${versionId}`;
