import type { CSSProperties } from 'react';
import { getTikTokHandle } from '../front-end-helpers/tiktok.helpers';
import { culinaryPalette } from '../theme/themeConfig';
import type { DraftPhotoFieldProps } from '../types/interfaces/DraftPhotoFieldProps';
import { RecipePhoto } from './RecipePhoto';
import { RecipePhotoPicker } from './RecipePhotoPicker';

const styles: Record<string, CSSProperties> = {
  field: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 16,
    marginBottom: 24
  },
  preview: {
    flex: '0 0 160px',
    height: 120,
    borderRadius: 16,
    overflow: 'hidden',
    fontSize: 13
  },
  details: {
    flex: '1 1 200px',
    minWidth: 0
  },
  label: {
    margin: '0 0 4px',
    fontWeight: 600,
    color: culinaryPalette.text
  },
  note: {
    margin: '0 0 12px',
    fontSize: 14,
    overflowWrap: 'anywhere',
    color: culinaryPalette.textSecondary
  }
};

export const DraftPhotoField = ({ photo, videoUrl, title, isDisabled, onChange }: DraftPhotoFieldProps) => {
  const handle = videoUrl && getTikTokHandle(videoUrl);
  const coverNote = handle ? `TikTok cover by ${handle}. The recipe will give them credit.` : 'TikTok cover. The recipe will link to the video.';

  return (
    <div style={styles.field}>
      <div style={styles.preview}>
        <RecipePhoto
          imageUrl={photo?.previewUrl ?? null}
          title={title}
        />
      </div>
      <div style={styles.details}>
        <p style={styles.label}>Recipe photo</p>
        <p style={styles.note}>{photo?.kind === 'tiktok' ? coverNote : photo ? 'Your photo.' : 'Optional. You can also add one later.'}</p>
        <RecipePhotoPicker
          hasPhoto={Boolean(photo)}
          isDisabled={isDisabled}
          onChoose={onChange}
          onRemove={() => onChange(null)}
        />
      </div>
    </div>
  );
};
