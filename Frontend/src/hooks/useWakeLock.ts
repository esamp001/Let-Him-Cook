import { useEffect, useState } from 'react';

// Keeps the screen on while active. Returns true only while the browser really does so.
export const useWakeLock = (isActive: boolean): boolean => {
  const [isScreenOn, setIsScreenOn] = useState(false);

  useEffect(() => {
    if (!isActive || !('wakeLock' in navigator)) return;

    let wakeLock: WakeLockSentinel | null = null;
    let isStopped = false;

    const keepScreenOn = async () => {
      if (document.visibilityState !== 'visible' || (wakeLock && !wakeLock.released)) return;

      try {
        const newWakeLock = await navigator.wakeLock.request('screen');

        if (isStopped) {
          await newWakeLock.release();
          return;
        }

        wakeLock = newWakeLock;
        setIsScreenOn(true);
        newWakeLock.addEventListener('release', () => setIsScreenOn(false));
      } catch {
        // The browser may refuse, for example when the battery is low. Cooking mode works without it.
        setIsScreenOn(false);
      }
    };

    void keepScreenOn();
    // The browser drops the lock when the app is hidden, so ask again when the cook returns.
    document.addEventListener('visibilitychange', keepScreenOn);

    return () => {
      isStopped = true;
      document.removeEventListener('visibilitychange', keepScreenOn);
      void wakeLock?.release();
    };
  }, [isActive]);

  return isScreenOn;
};
