import { AwsV4Signer } from 'aws4fetch';
import { createPhotoStorageError } from '../../back-end-helpers/photo-storage-error.helpers.js';
import { getPhotoType } from '../../back-end-helpers/recipe-photo.helpers.js';
import { env } from '../../config/env.js';

const requestTimeoutMs = 20_000;

const requestR2 = async (method: 'GET' | 'PUT' | 'DELETE', fileKey: string, photo?: Buffer): Promise<Response> => {
  const { r2AccountId, r2Bucket, r2AccessKeyId, r2SecretAccessKey } = env;

  if (!r2AccountId || !r2Bucket || !r2AccessKeyId || !r2SecretAccessKey) {
    throw createPhotoStorageError('PHOTO_STORAGE_OFF', 'Photo storage is not set up.');
  }

  // R2 uses the same signed requests as Amazon S3.
  const { url, headers } = await new AwsV4Signer({
    method,
    url: `https://${r2AccountId}.r2.cloudflarestorage.com/${r2Bucket}/${fileKey}`,
    headers: photo ? { 'Content-Type': getPhotoType(photo) ?? 'application/octet-stream' } : {},
    accessKeyId: r2AccessKeyId,
    secretAccessKey: r2SecretAccessKey,
    service: 's3',
    region: 'auto',
  }).sign();

  let response: Response;

  try {
    response = await fetch(url, { method, headers, body: photo ? new Uint8Array(photo) : undefined, signal: AbortSignal.timeout(requestTimeoutMs) });
  } catch {
    throw createPhotoStorageError('PHOTO_STORAGE_UNAVAILABLE', 'R2 could not be reached.');
  }

  if (!response.ok && response.status !== 404) {
    throw createPhotoStorageError('PHOTO_STORAGE_UNAVAILABLE', `R2 returned status ${response.status}.`);
  }

  return response;
};

export const savePhotoFile = async (fileKey: string, photo: Buffer): Promise<void> => {
  const { ok } = await requestR2('PUT', fileKey, photo);

  if (!ok) throw createPhotoStorageError('PHOTO_STORAGE_UNAVAILABLE', 'The R2 bucket was not found.');
};

export const readPhotoFile = async (fileKey: string): Promise<Buffer | undefined> => {
  const response = await requestR2('GET', fileKey);
  if (!response.ok) return undefined;

  try {
    return Buffer.from(await response.arrayBuffer());
  } catch {
    throw createPhotoStorageError('PHOTO_STORAGE_UNAVAILABLE', 'The photo from R2 was cut off.');
  }
};

// The user's change is already saved when a file is deleted, so a failure is logged instead of shown.
export const deletePhotoFile = async (fileKey: string): Promise<void> => {
  try {
    await requestR2('DELETE', fileKey);
  } catch (error) {
    console.error(`Photo file ${fileKey} was not deleted from R2.`, error);
  }
};
