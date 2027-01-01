import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { RedoOutlined, RetweetOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { useYouTubePlayer } from '../hooks/useYouTubePlayer';
import { culinaryPalette } from '../theme/themeConfig';
import { youTubePlayerStates } from '../types/youtube';
import type { StepClipPlayerProps } from '../types/interfaces/StepClipPlayerProps';

const checkIntervalMs = 100;

const styles: Record<string, CSSProperties> = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    maxHeight: '100%'
  },
  hidden: {
    display: 'none'
  },
  // YouTube does not allow a player smaller than 200 by 200.
  video: {
    flex: '0 1 auto',
    width: '100%',
    minHeight: 200,
    aspectRatio: '16 / 9',
    borderRadius: 16,
    overflow: 'hidden',
    background: culinaryPalette.primary
  },
  controls: {
    display: 'flex',
    flex: 'none',
    justifyContent: 'center',
    gap: 8
  }
};

// Plays one part of the video and stops at its end. The video stays loaded while the cook moves between steps.
export const StepClipPlayer = ({ videoId, clip, isActive, onFail }: StepClipPlayerProps) => {
  const { containerRef, player, hasFailed } = useYouTubePlayer(videoId);
  const [isRepeating, setIsRepeating] = useState(false);
  const [replayCount, setReplayCount] = useState(0);
  // Read while the clip plays, so changing it does not start the clip again.
  const isRepeatingRef = useRef(false);

  useEffect(() => {
    if (hasFailed) onFail();
  }, [hasFailed, onFail]);

  useEffect(() => {
    if (!player) return;

    if (!clip || !isActive) {
      player.pauseVideo();
      return;
    }

    const { startSeconds, endSeconds } = clip;
    let phase: 'starting' | 'playing' | 'ending' | 'stopped' = 'starting';

    const startClip = () => {
      phase = 'starting';
      player.seekTo(startSeconds, true);
      player.playVideo();
    };

    startClip();

    const interval = window.setInterval(() => {
      const time = player.getCurrentTime();
      const isPlaying = player.getPlayerState() === youTubePlayerStates.playing;
      const isPastEnd = player.getPlayerState() === youTubePlayerStates.ended || (endSeconds !== null && time >= endSeconds);

      // Right after a jump, the player can still report the old time.
      if (phase === 'starting' && isPlaying && !isPastEnd && time >= startSeconds - 1) {
        phase = 'playing';
      } else if (phase === 'playing' && isPastEnd) {
        if (isRepeatingRef.current) {
          startClip();
          return;
        }

        player.pauseVideo();
        phase = 'ending';
      } else if (phase === 'ending' && !isPlaying) {
        phase = 'stopped';
      } else if (phase === 'stopped' && isPlaying) {
        // The cook pressed play in the video itself.
        startClip();
      }
    }, checkIntervalMs);

    return () => window.clearInterval(interval);
  }, [player, clip, isActive, replayCount]);

  const toggleRepeat = () => {
    isRepeatingRef.current = !isRepeating;
    setIsRepeating(!isRepeating);
  };

  return (
    <div style={{ ...styles.wrapper, ...(clip && isActive ? {} : styles.hidden) }}>
      <div
        ref={containerRef}
        style={styles.video}
      />
      <div style={styles.controls}>
        <Button
          icon={<RedoOutlined />}
          onClick={() => setReplayCount((previousCount) => previousCount + 1)}
        >
          Replay
        </Button>
        <Button
          type={isRepeating ? 'primary' : 'default'}
          icon={<RetweetOutlined />}
          aria-pressed={isRepeating}
          onClick={toggleRepeat}
        >
          Repeat
        </Button>
      </div>
    </div>
  );
};
