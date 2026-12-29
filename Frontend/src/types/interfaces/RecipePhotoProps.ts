import type { CSSProperties } from 'react';

export interface RecipePhotoProps {
  imageUrl: string | null;
  title: string;
  className?: string;
  style?: CSSProperties;
}
