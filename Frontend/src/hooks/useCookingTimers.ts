import { useEffect, useRef, useState } from 'react';
import { playTimerSound } from '../front-end-helpers/timer-sound.helpers';
import type { CookingTimer } from '../types/interfaces/CookingTimer';
import type { CookingTimers } from '../types/interfaces/CookingTimers';

const vibrationPattern = [400, 200, 400, 1000, 400, 200, 400];

export const useCookingTimers = (): CookingTimers => {
  const [savedTimers, setSavedTimers] = useState<CookingTimer[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const audioContext = useRef<AudioContext | null>(null);
  const previousFinishedCount = useRef(0);

  // The time left comes from the clock, so it is right again after the phone was locked.
  const timers = savedTimers.map((timer) => timer.endsAt === null ? timer : { ...timer, secondsLeft: Math.max(0, Math.ceil((timer.endsAt - now) / 1000)) });
  const isCounting = timers.some(({ endsAt, secondsLeft }) => endsAt !== null && secondsLeft > 0);
  const finishedCount = timers.filter(({ secondsLeft }) => secondsLeft === 0).length;

  useEffect(() => {
    if (!isCounting) return;

    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, [isCounting]);

  // Rings when another timer ends. Removing a finished timer stops the sound.
  useEffect(() => {
    const hasNewFinishedTimer = finishedCount > previousFinishedCount.current;
    previousFinishedCount.current = finishedCount;
    if (!hasNewFinishedTimer || !audioContext.current) return;

    void audioContext.current.resume();
    const stopSound = playTimerSound(audioContext.current);
    navigator.vibrate?.(vibrationPattern);

    return () => {
      stopSound();
      navigator.vibrate?.(0);
    };
  }, [finishedCount]);

  useEffect(() => () => {
    void audioContext.current?.close();
    audioContext.current = null;
  }, []);

  const startTimer = (id: string, name: string, seconds: number) => {
    const startedAt = Date.now();
    // Browsers only allow sound that was prepared during a tap.
    audioContext.current ??= new AudioContext();
    void audioContext.current.resume();
    setNow(startedAt);
    setSavedTimers((previousTimers) => [...previousTimers.filter((timer) => timer.id !== id), { id, name, endsAt: startedAt + seconds * 1000, secondsLeft: seconds }]);
  };

  const toggleTimer = (id: string) => {
    const changedAt = Date.now();
    setNow(changedAt);
    setSavedTimers((previousTimers) => previousTimers.map((timer) => {
      if (timer.id !== id) return timer;
      if (timer.endsAt === null) return { ...timer, endsAt: changedAt + timer.secondsLeft * 1000 };

      return { ...timer, endsAt: null, secondsLeft: Math.max(0, Math.ceil((timer.endsAt - changedAt) / 1000)) };
    }));
  };

  const removeTimer = (id: string) => {
    setSavedTimers((previousTimers) => previousTimers.filter((timer) => timer.id !== id));
  };

  return { timers, startTimer, toggleTimer, removeTimer };
};
