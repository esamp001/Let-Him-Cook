import type { CookingTimer } from './CookingTimer';

export interface CookingTimers {
  timers: CookingTimer[];
  startTimer: (id: string, name: string, seconds: number) => void;
  toggleTimer: (id: string) => void;
  removeTimer: (id: string) => void;
}
