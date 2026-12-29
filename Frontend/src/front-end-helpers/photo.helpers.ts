const maxPhotoSize = 1_600;
const photoQuality = 0.85;

/**
 * Name: preparePhoto.
 * Returns: A JPEG copy of the photo, at most 1,600 pixels on its longest side.
 * Parameters: file, the picture the user chose.
 * Description: Redraws the photo so uploads stay small and hidden details, such as where it was taken, are removed.
 */
export const preparePhoto = async (file: File): Promise<Blob> => {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxPhotoSize / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));

  const context = canvas.getContext('2d');
  if (!context) throw new Error('This browser cannot prepare photos.');

  // JPEG has no transparency, so transparent areas become white instead of black.
  context.fillStyle = '#FFFFFF';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob((photo) => photo ? resolve(photo) : reject(new Error('This photo could not be prepared.')), 'image/jpeg', photoQuality);
  });
};

/**
 * Name: canShowPhoto.
 * Returns: True when the browser can load the link as a picture.
 * Parameters: photoUrl, the link the user pasted.
 * Description: Catches links to web pages and sites that block their pictures before the link is saved.
 */
export const canShowPhoto = (photoUrl: string): Promise<boolean> => {
  return new Promise((resolve) => {
    const image = new Image();
    image.referrerPolicy = 'no-referrer';
    image.onload = () => resolve(true);
    image.onerror = () => resolve(false);
    image.src = photoUrl;
  });
};
