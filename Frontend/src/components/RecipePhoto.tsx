import { useState, type CSSProperties } from 'react';
import { culinaryPalette } from '../theme/themeConfig';
import type { RecipePhotoProps } from '../types/interfaces/RecipePhotoProps';

const styles: Record<string, CSSProperties> = {
  photo: {
    display: 'block',
    width: '100%',
    height: '100%',
    objectFit: 'cover'
  },
  empty: {
    display: 'grid',
    placeItems: 'center',
    width: '100%',
    height: '100%',
    background: culinaryPalette.photoPlaceholder,
    color: culinaryPalette.textSecondary
  }
};

export const RecipePhoto = ({ imageUrl, title, className, style }: RecipePhotoProps) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  // A linked photo can disappear from the other site at any time.
  if (!imageUrl || failedUrl === imageUrl) {
    return (
      <div
        className={className}
        style={{ ...styles.empty, ...style }}
      >
        No photo available
      </div>
    );
  }

  return (
    <img
      alt={title}
      src={imageUrl}
      className={className}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailedUrl(imageUrl)}
      style={{ ...styles.photo, ...style }}
    />
  );
};
