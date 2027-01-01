import type { CookingTimer } from './CookingTimer';

export interface CookingTimerListProps {
  timers: CookingTimer[];
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
}
