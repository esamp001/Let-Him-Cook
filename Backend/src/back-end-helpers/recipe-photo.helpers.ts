const jpegSignature = Buffer.from([0xff, 0xd8, 0xff]);

/**
 * Name: isJpegPhoto.
 * Returns: True when the uploaded body is a JPEG file.
 * Parameters: body, the raw request body, which is only a Buffer when the request was sent as image/jpeg.
 * Description: Checks the first bytes of the file, because the content type alone can be faked.
 */
export const isJpegPhoto = (body: unknown): body is Buffer => {
  return Buffer.isBuffer(body) && body.subarray(0, jpegSignature.length).equals(jpegSignature);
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
export const buildPhotoFileKey = (recipeId: string, versionId: string): string => `recipes/${recipeId}/${versionId}.jpg`;
