// What one message from TikTok's player says. Each message fills in only its own part.
export interface TikTokPlayerUpdate {
  isReady: boolean;
  state: number | null;
  currentTime: number | null;
}
