import { useState, type CSSProperties } from 'react';
import { PlayCircleOutlined } from '@ant-design/icons';
import { Button, Typography } from 'antd';
import { culinaryPalette } from '../theme/themeConfig';
import type { YouTubePlayerProps } from '../types/interfaces/YouTubePlayerProps';

const styles: Record<string, CSSProperties> = {
  wrapper: {
    width: '100%',
    maxWidth: 640
  },
  frame: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    width: '100%',
    aspectRatio: '16 / 9',
    padding: 16,
    boxSizing: 'border-box',
    textAlign: 'center',
    borderRadius: 16,
    background: culinaryPalette.primary
  },
  video: {
    display: 'block',
    width: '100%',
    aspectRatio: '16 / 9',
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

export const YouTubePlayer = ({ videoId, title }: YouTubePlayerProps) => {
  const [isPlaying, setIsPlaying] = useState(false);

  return (
    <div style={styles.wrapper}>
      {isPlaying ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
          title={`YouTube video for ${title}`}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          // YouTube refuses to play when it cannot see which site shows the video.
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          style={styles.video}
        />
      ) : (
        <div style={styles.frame}>
          <Button
            icon={<PlayCircleOutlined />}
            onClick={() => setIsPlaying(true)}
          >
            Play video
          </Button>
          <p style={styles.note}>The video loads from YouTube when you press play.</p>
        </div>
      )}
      <p style={styles.source}>
        Video:{' '}
        <Typography.Link
          href={`https://www.youtube.com/watch?v=${videoId}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          View on YouTube
        </Typography.Link>
      </p>
    </div>
  );
};
