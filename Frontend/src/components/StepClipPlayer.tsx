import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { RedoOutlined, RetweetOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { useStepVideoPlayer } from '../hooks/useStepVideoPlayer';
import { culinaryPalette } from '../theme/themeConfig';
import { videoPlayerStates } from '../types/step-video';
import type { StepClipPlayerProps } from '../types/interfaces/StepClipPlayerProps';

const checkIntervalMs = 100;
// A player that still shows another part of the video after this time missed the jump.
const jumpTimeMs = 2_000;

const styles: Record<string, CSSProperties> = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    maxHeight: '100%'
  },
  // A tall video has its buttons beside it.
  tallWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  hidden: {
    display: 'none'
  },
  // YouTube does not allow a player smaller than 200 by 200.
  videoFrame: {
    position: 'relative',
    flex: '0 1 auto',
    width: '100%',
    minHeight: 200,
    aspectRatio: '16 / 9',
    borderRadius: 16,
    overflow: 'hidden',
    background: culinaryPalette.primary
  },
  video: {
    width: '100%',
    height: '100%'
  },
  endCover: {
    position: 'absolute',
    inset: 0,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    padding: 8,
    background: culinaryPalette.surfaceMuted
  },
  controls: {
    display: 'flex',
    flex: 'none',
    justifyContent: 'center',
    gap: 8
  },
  tallControls: {
    flexDirection: 'column',
    width: 104
  },
  pressNote: {
    margin: 0,
    fontSize: 14,
    fontWeight: 600,
    color: culinaryPalette.text
  }
};

// Plays one part of the video and stops at its end. The video stays loaded while the cook moves between steps.
export const StepClipPlayer = ({ video, clip, isActive, tallHeight, endCover, onFail }: StepClipPlayerProps) => {
  const { containerRef, player, hasFailed, needsPress } = useStepVideoPlayer(video);
  const isTall = video.platform === 'tiktok';
  const [hasEnded, setHasEnded] = useState(false);
  const isCovered = isTall && hasEnded;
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
    let missedSince: number | null = null;
    let hasJumpedAgain = false;

    const startClip = () => {
      phase = 'starting';
      setHasEnded(false);
      player.seekTo(startSeconds, true);
      player.playVideo();
    };

    startClip();

    const interval = window.setInterval(() => {
      const time = player.getCurrentTime();
      const isPlaying = player.getPlayerState() === videoPlayerStates.playing;
      const isPastEnd = player.getPlayerState() === videoPlayerStates.ended || (endSeconds !== null && time >= endSeconds);

      // Right after a jump, the player can still report the old time.
      if (phase === 'starting' && isPlaying && !isPastEnd && time >= startSeconds - 1) {
        phase = 'playing';
      } else if (phase === 'starting' && isPlaying && !hasJumpedAgain) {
        // A player can ignore a jump that comes before its first play.
        missedSince ??= Date.now();
        if (Date.now() - missedSince < jumpTimeMs) return;

        hasJumpedAgain = true;
        startClip();
      } else if (phase === 'playing' && isPastEnd) {
        if (isRepeatingRef.current) {
          startClip();
          return;
        }

        player.pauseVideo();
        phase = 'ending';
        setHasEnded(true);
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
    <div style={{ ...styles.wrapper, ...(isTall ? styles.tallWrapper : {}), ...(clip && isActive ? {} : styles.hidden) }}>
      <div
        style={{
          ...styles.videoFrame,
          ...(isTall ? { width: `min(${Math.round(tallHeight * 9 / 16)}px, calc(100% - 116px))`, minHeight: 0, aspectRatio: '9 / 16' } : {}),
          ...(isCovered ? { background: culinaryPalette.surfaceMuted } : {})
        }}
      >
        <div
          ref={containerRef}
          style={{ ...styles.video, ...(isCovered ? { visibility: 'hidden' } : {}) }}
        />
        {isCovered && <div style={styles.endCover}>{endCover}</div>}
      </div>
      <div style={{ ...styles.controls, ...(isTall ? styles.tallControls : {}) }}>
        {needsPress && (
          <p
            role="status"
            style={styles.pressNote}
          >
            Press the video to play it.
          </p>
        )}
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
