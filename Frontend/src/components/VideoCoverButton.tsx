import type { CSSProperties } from 'react';
import { CaretRightFilled } from '@ant-design/icons';
import { Button } from 'antd';
import { culinaryPalette } from '../theme/themeConfig';
import type { VideoCoverButtonProps } from '../types/interfaces/VideoCoverButtonProps';

const styles: Record<string, CSSProperties> = {
  button: {
    position: 'relative',
    display: 'block',
    width: '100%',
    height: 'auto',
    padding: 0,
    border: 0,
    borderRadius: 16,
    overflow: 'hidden',
    background: culinaryPalette.primary
  },
  image: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    // YouTube's smaller thumbnail has black bars above and below, which this crops away.
    objectFit: 'cover'
  },
  playIcon: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 72,
    height: 72,
    borderRadius: '50%',
    fontSize: 32,
    color: culinaryPalette.primary,
    background: culinaryPalette.surface,
    boxShadow: '0 6px 20px rgba(0, 0, 0, 0.35)'
  }
};

export const VideoCoverButton = ({ imageUrl, title, onPlay, onImageError, onImageLoad, children, style }: VideoCoverButtonProps) => {
  return (
    <Button
      aria-label={`Play video: ${title}`}
      onClick={onPlay}
      style={{ ...styles.button, ...style }}
    >
      <img
        key={imageUrl}
        alt=""
        src={imageUrl}
        referrerPolicy="no-referrer"
        onLoad={(event) => onImageLoad?.(event.currentTarget.naturalWidth)}
        onError={onImageError}
        style={styles.image}
      />
      <span style={styles.playIcon}>
        <CaretRightFilled />
      </span>
      {children}
    </Button>
  );
};
