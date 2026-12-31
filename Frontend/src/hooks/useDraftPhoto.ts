import { useEffect, useState } from 'react';
import type { DraftPhoto } from '../types/recipe';

export const useDraftPhoto = () => {
  const [draftPhoto, setDraftPhoto] = useState<DraftPhoto | null>(null);

  // The browser keeps an uploaded photo's preview in memory until it is released.
  useEffect(() => () => {
    if (draftPhoto?.kind === 'file') URL.revokeObjectURL(draftPhoto.previewUrl);
  }, [draftPhoto]);

  return { draftPhoto, setDraftPhoto };
};
