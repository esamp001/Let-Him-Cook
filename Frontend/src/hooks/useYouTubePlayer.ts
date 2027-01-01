import { useEffect, useState } from 'react';
import type { YouTubeApi } from '../types/interfaces/YouTubeApi';
import type { YouTubeApiPlayer } from '../types/interfaces/YouTubeApiPlayer';
import type { YouTubeWindow } from '../types/interfaces/YouTubeWindow';

const playerAnswerTimeMs = 8_000;
let youTubeApiPromise: Promise<YouTubeApi> | null = null;

// Loads YouTube's script once, and only after someone asks for a video.
const loadYouTubeApi = (): Promise<YouTubeApi> => {
  youTubeApiPromise ??= new Promise<YouTubeApi>((resolve, reject) => {
    const youTubeWindow = window as YouTubeWindow;
    const script = document.createElement('script');

    youTubeWindow.onYouTubeIframeAPIReady = () => resolve(youTubeWindow.YT as YouTubeApi);
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      script.remove();
      // The next press tries again.
      youTubeApiPromise = null;
      reject(new Error('YouTube could not be loaded.'));
    };
    document.head.append(script);
  });

  return youTubeApiPromise;
};

// Puts YouTube's player in the element with containerRef. The player is null until it is ready.
export const useYouTubePlayer = (videoId: string | null) => {
  // State instead of a ref object, because a full-screen panel adds its content after the first render.
  const [container, containerRef] = useState<HTMLDivElement | null>(null);
  const [player, setPlayer] = useState<YouTubeApiPlayer | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!container || !videoId) return;

    let isCurrent = true;
    let apiPlayer: YouTubeApiPlayer | null = null;
    const handleFailure = () => {
      if (isCurrent) setHasFailed(true);
    };
    const answerTimeout = window.setTimeout(handleFailure, playerAnswerTimeMs);

    const createPlayer = async () => {
      try {
        const youTubeApi = await loadYouTubeApi();
        if (!isCurrent) return;

        // YouTube replaces this element, so it must not be one that React manages.
        const target = document.createElement('div');
        container.append(target);
        apiPlayer = new youTubeApi.Player(target, {
          host: 'https://www.youtube-nocookie.com',
          width: '100%',
          height: '100%',
          videoId,
          playerVars: { playsinline: 1, rel: 0 },
          events: {
            onReady: () => {
              window.clearTimeout(answerTimeout);
              if (isCurrent) setPlayer(apiPlayer);
            },
            onError: handleFailure,
          },
        });
      } catch {
        handleFailure();
      }
    };

    void createPlayer();

    return () => {
      isCurrent = false;
      window.clearTimeout(answerTimeout);
      apiPlayer?.destroy();
      container.replaceChildren();
      setPlayer(null);
    };
  }, [container, videoId]);

  return { containerRef, player, hasFailed };
};
