import { useState, type CSSProperties } from 'react';
import { PlayCircleOutlined } from '@ant-design/icons';
import { Button, Typography } from 'antd';
import { getYouTubeThumbnailUrls } from '../front-end-helpers/recipe-video.helpers';
import { culinaryPalette } from '../theme/themeConfig';
import { VideoCoverButton } from './VideoCoverButton';
import type { YouTubePlayerProps } from '../types/interfaces/YouTubePlayerProps';

// YouTube answers a missing thumbnail with a grey picture of this width instead of a failed request.
const missingThumbnailWidth = 120;

const styles: Record<string, CSSProperties> = {
  wrapper: {
    width: '100%'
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
  thumbnailButton: {
    aspectRatio: '16 / 9'
  },
  unavailable: {
    margin: 0,
    padding: '14px 16px',
    borderRadius: 16,
    fontSize: 14,
    color: culinaryPalette.textSecondary,
    background: culinaryPalette.surfaceMuted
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
  const [thumbnailIndex, setThumbnailIndex] = useState(0);
  const [isUnavailable, setIsUnavailable] = useState(false);
  const thumbnailUrls = getYouTubeThumbnailUrls(videoId);
  const thumbnailUrl = thumbnailUrls[thumbnailIndex];

  const showNextThumbnail = () => setThumbnailIndex((previousIndex) => previousIndex + 1);

  // Every working video has the smallest thumbnail. A failed request proves nothing, so then the video can still be played.
  const handleThumbnailLoad = (imageWidth: number) => {
    if (imageWidth > missingThumbnailWidth) return;

    if (thumbnailIndex === thumbnailUrls.length - 1) {
      setIsUnavailable(true);
      return;
    }

    showNextThumbnail();
  };

  if (isUnavailable) return <p style={styles.unavailable}>This video is no longer available.</p>;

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
      ) : thumbnailUrl ? (
        <VideoCoverButton
          imageUrl={thumbnailUrl}
          title={title}
          onPlay={() => setIsPlaying(true)}
          onImageLoad={handleThumbnailLoad}
          onImageError={showNextThumbnail}
          style={styles.thumbnailButton}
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
