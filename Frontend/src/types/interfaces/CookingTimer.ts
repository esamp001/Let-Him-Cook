export interface CookingTimer {
  id: string;
  name: string;
  // When it ends, in milliseconds since 1970. Null while paused.
  endsAt: number | null;
  secondsLeft: number;
}
