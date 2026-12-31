import { app } from './app.js';
import { env } from './config/env.js';
import { startSessionCleanupJob } from './modules/auth/session-cleanup.job.js';

app.listen(env.port, () => {
  console.log(`AI: Cloudflare, ${env.cloudflareAiModel}`);
  console.log(`Let Him Cook API listening on http://localhost:${env.port}`);
  startSessionCleanupJob();
});
