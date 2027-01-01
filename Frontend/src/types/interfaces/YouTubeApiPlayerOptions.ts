export interface YouTubeApiPlayerOptions {
  host: string;
  width: string;
  height: string;
  videoId: string;
  playerVars: Record<string, number>;
  events: { onReady: () => void; onError: () => void };
}
