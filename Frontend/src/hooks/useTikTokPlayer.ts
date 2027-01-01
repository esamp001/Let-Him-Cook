import { useEffect, useState } from 'react';
import { getTikTokPlayerStatus, getTikTokPlayerUpdate } from '../front-end-helpers/tiktok.helpers';
import { videoPlayerStates } from '../types/step-video';
import type { StepVideoPlayer } from '../types/interfaces/StepVideoPlayer';

const tikTokOrigin = 'https://www.tiktok.com';
const playerAnswerTimeMs = 8_000;
// TikTok reports the time only now and then, so the time since its last report is added, up to this much.
const maxAddedSeconds = 1;

// Puts TikTok's player in the element with containerRef. The player is null until it is ready.
export const useTikTokPlayer = (videoId: string | null) => {
  // State instead of a ref object, because a full-screen panel adds its content after the first render.
  const [container, containerRef] = useState<HTMLDivElement | null>(null);
  const [player, setPlayer] = useState<StepVideoPlayer | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  // True when the browser, such as an iPhone in Low Power Mode, wants a press on the video itself.
  const [needsPress, setNeedsPress] = useState(false);

  useEffect(() => {
    if (!container || !videoId) return;

    const iframe = document.createElement('iframe');
    let playerState: number | null = null;
    let reportedTime = 0;
    let reportedAt = 0;
    let hasPlayed = false;
    let isPauseWanted = false;

    const sendCommand = (type: string, value?: number) => {
      iframe.contentWindow?.postMessage({ type, value, 'x-tiktok-player': true }, tikTokOrigin);
    };

    const tikTokPlayer: StepVideoPlayer = {
      playVideo: () => {
        isPauseWanted = false;
        sendCommand('play');
      },
      pauseVideo: () => {
        isPauseWanted = true;
        sendCommand('pause');
      },
      seekTo: (seconds) => sendCommand('seekTo', seconds),
      getCurrentTime: () => (
        playerState === videoPlayerStates.playing ? reportedTime + Math.min((performance.now() - reportedAt) / 1_000, maxAddedSeconds) : reportedTime
      ),
      getPlayerState: () => playerState ?? -1,
    };

    const handleFailure = () => setHasFailed(true);
    const answerTimeout = window.setTimeout(handleFailure, playerAnswerTimeMs);

    const handleMessage = ({ origin, source, data }: MessageEvent<unknown>) => {
      if (origin !== tikTokOrigin || source !== iframe.contentWindow) return;

      const status = getTikTokPlayerStatus(data);
      if (!status) return;

      window.clearTimeout(answerTimeout);
      if (status === 'blocked') handleFailure();
      if (status === 'needs_press') setNeedsPress(true);

      const { isReady, state, currentTime } = getTikTokPlayerUpdate(data);
      if (isReady) setPlayer(tikTokPlayer);

      if (state !== null) {
        // The added time must not grow while the video was paused.
        reportedTime = tikTokPlayer.getCurrentTime();
        reportedAt = performance.now();
        playerState = state;

        if (state === videoPlayerStates.playing) {
          setNeedsPress(false);
          // TikTok ignores a pause that comes before its first play.
          if (!hasPlayed && isPauseWanted) sendCommand('pause');
          hasPlayed = true;
        }
      }

      if (currentTime !== null) {
        reportedTime = currentTime;
        reportedAt = performance.now();
      }
    };

    window.addEventListener('message', handleMessage);
    // Without autoplay, TikTok's player never says that it is ready and ignores every command.
    iframe.src = `${tikTokOrigin}/player/v1/${videoId}?autoplay=1&rel=0`;
    iframe.title = 'TikTok video';
    iframe.allow = 'autoplay; encrypted-media; fullscreen';
    Object.assign(iframe.style, { display: 'block', width: '100%', height: '100%', border: '0' });
    container.append(iframe);

    return () => {
      window.clearTimeout(answerTimeout);
      window.removeEventListener('message', handleMessage);
      iframe.remove();
      setPlayer(null);
    };
  }, [container, videoId]);

  return { containerRef, player, hasFailed, needsPress };
};
