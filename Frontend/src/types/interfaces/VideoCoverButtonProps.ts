import type { CSSProperties, ReactNode } from 'react';

export interface VideoCoverButtonProps {
  imageUrl: string;
  title: string;
  onPlay: () => void;
  onImageError: () => void;
  onImageLoad?: (imageWidth: number) => void;
  children?: ReactNode;
  style: CSSProperties;
}
