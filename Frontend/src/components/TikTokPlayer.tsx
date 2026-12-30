import { useState, type CSSProperties } from 'react';
import { PlayCircleOutlined } from '@ant-design/icons';
import { Button, Typography } from 'antd';
import { getTikTokHandle, getTikTokVideoId } from '../front-end-helpers/tiktok.helpers';
import { culinaryPalette } from '../theme/themeConfig';
import type { TikTokPlayerProps } from '../types/interfaces/TikTokPlayerProps';

const styles: Record<string, CSSProperties> = {
  wrapper: {
    width: '100%',
    maxWidth: 260
  },
  frame: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
    aspectRatio: '9 / 16',
    padding: 20,
    boxSizing: 'border-box',
    textAlign: 'center',
    borderRadius: 16,
    color: culinaryPalette.surface,
    background: culinaryPalette.primary
  },
  compactWrapper: {
    maxWidth: '100%'
  },
  compactFrame: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    aspectRatio: 'auto',
    padding: 16,
    textAlign: 'left'
  },
  handle: {
    maxWidth: '100%',
    minWidth: 0,
    fontSize: 15,
    overflowWrap: 'anywhere'
  },
  playButton: {
    flex: 'none'
  },
  video: {
    display: 'block',
    width: '100%',
    maxWidth: 260,
    margin: '0 auto',
    aspectRatio: '9 / 16',
    border: 0,
    borderRadius: 16,
    background: culinaryPalette.text
  },
  note: {
    margin: 0,
    fontSize: 13,
    lineHeight: 1.5,
    color: culinaryPalette.successBackground
  },
  source: {
    margin: '10px 0 0',
    fontSize: 13,
    color: culinaryPalette.textMuted
  }
};

export const TikTokPlayer = ({ videoUrl, title, isCompact = false }: TikTokPlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const videoId = getTikTokVideoId(videoUrl);
  const handle = getTikTokHandle(videoUrl);
  const frameStyle = { ...styles.frame, ...(isCompact ? styles.compactFrame : {}) };

  return (
    <div style={{ ...styles.wrapper, ...(isCompact ? styles.compactWrapper : {}) }}>
      {!videoId ? (
        <div style={frameStyle}>
          <p style={styles.note}>This video cannot be played here. Open it on TikTok instead.</p>
        </div>
      ) : isPlaying ? (
        <iframe
          src={`https://www.tiktok.com/player/v1/${videoId}?autoplay=1&rel=0`}
          title={`TikTok video for ${title}`}
          allow="autoplay; encrypted-media; fullscreen"
          allowFullScreen
          style={styles.video}
        />
      ) : (
        <div style={frameStyle}>
          <Button
            icon={<PlayCircleOutlined />}
            onClick={() => setIsPlaying(true)}
            style={styles.playButton}
          >
            Play video
          </Button>
          {handle && <strong style={styles.handle}>{handle}</strong>}
          {!isCompact && <p style={styles.note}>The video loads from TikTok when you press play.</p>}
        </div>
      )}
      <p style={styles.source}>
        Source:{' '}
        <Typography.Link
          href={videoUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          View on TikTok
        </Typography.Link>
      </p>
    </div>
  );
};
