export interface WorkerEnv {
  // The backend's HTTPS address, from wrangler.jsonc.
  API_ORIGIN: string;
  // Shared with Nginx, so only this Worker can reach the backend.
  PROXY_SECRET: string;
}
