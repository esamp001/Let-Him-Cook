import { getPhotoType } from '../../back-end-helpers/recipe-photo.helpers.js';
import { isTikTokImageUrl } from '../../back-end-helpers/tiktok.helpers.js';

const requestTimeoutMs = 10_000;
const maxCoverBytes = 2 * 1_024 * 1_024;

// Opens only TikTok's own image servers and never follows a redirect, so it cannot be led to a private address.
export const readTikTokCover = async (coverUrl: string): Promise<Buffer | undefined> => {
  if (!isTikTokImageUrl(coverUrl)) return undefined;

  try {
    const response = await fetch(coverUrl, { redirect: 'manual', signal: AbortSignal.timeout(requestTimeoutMs) });
    if (!response.ok || !response.body) return undefined;

    const chunks: Uint8Array[] = [];
    let size = 0;

    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > maxCoverBytes) return undefined;
      chunks.push(chunk);
    }

    const cover = Buffer.concat(chunks);

    return getPhotoType(cover) ? cover : undefined;
  } catch {
    // The cover is optional, so the recipe stays saved when TikTok cannot be reached.
    return undefined;
  }
};
