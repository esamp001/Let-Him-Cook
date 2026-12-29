import { useState, type CSSProperties } from 'react';
import { PlayCircleOutlined } from '@ant-design/icons';
import { Button, Typography } from 'antd';
import { getTikTokVideoId } from '../front-end-helpers/tiktok.helpers';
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
    border: `1px solid ${culinaryPalette.warmBorder}`,
    background: culinaryPalette.warmSurface
  },
  video: {
    display: 'block',
    width: '100%',
    aspectRatio: '9 / 16',
    border: 0,
    borderRadius: 16,
    background: culinaryPalette.text
  },
  note: {
    margin: 0,
    fontSize: 13,
    lineHeight: 1.5,
    color: culinaryPalette.textSecondary
  },
  source: {
    margin: '10px 0 0',
    fontSize: 13,
    color: culinaryPalette.textMuted
  }
};

export const TikTokPlayer = ({ videoUrl, title }: TikTokPlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const videoId = getTikTokVideoId(videoUrl);

  return (
    <div style={styles.wrapper}>
      {!videoId ? (
        <div style={styles.frame}>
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
        <div style={styles.frame}>
          <Button
            type="primary"
            icon={<PlayCircleOutlined />}
            onClick={() => setIsPlaying(true)}
          >
            Play video
          </Button>
          <p style={styles.note}>The video loads from TikTok when you press play.</p>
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
