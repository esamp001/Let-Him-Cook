import { randomUUID } from 'node:crypto';
import { db } from '../../database/knex.js';

export const countLinkImports = async (userId: string, since: Date): Promise<number> => {
  const [{ count }] = await db('recipe_link_imports')
    .where({ user_id: userId })
    .andWhere('createdAt', '>=', since)
    .count<{ count: string }[]>('* as count');

  return Number(count);
};

// Locking the user's row makes simultaneous requests wait, so they cannot go over the monthly limit.
export const startLinkImport = async (userId: string, sourceUrl: string, since: Date, limit: number): Promise<string | null> => {
  return db.transaction(async (transaction) => {
    await transaction('users').select('id').where({ id: userId }).forUpdate();

    const [{ count }] = await transaction('recipe_link_imports')
      .where({ user_id: userId })
      .andWhere('createdAt', '>=', since)
      .count<{ count: string }[]>('* as count');

    if (Number(count) >= limit) return null;

    const id = randomUUID();
    await transaction('recipe_link_imports').insert({ id, user_id: userId, source_url: sourceUrl });

    return id;
  });
};

export const saveLinkImportCredits = async (importId: string, userId: string, creditsUsed: number): Promise<void> => {
  await db('recipe_link_imports')
    .where({ id: importId, user_id: userId })
    .update({ credits_used: creditsUsed, updatedAt: db.fn.now() });
};

export const saveLinkImportCover = async (importId: string, userId: string, coverUrl: string): Promise<void> => {
  await db('recipe_link_imports')
    .where({ id: importId, user_id: userId })
    .update({ cover_url: coverUrl, updatedAt: db.fn.now() });
};

export const findLinkImportCover = async (importId: string, userId: string, sourceUrl: string): Promise<string | null> => {
  const linkImport = await db('recipe_link_imports')
    .where({ id: importId, user_id: userId, source_url: sourceUrl })
    .first<{ cover_url: string | null } | undefined>('cover_url');

  return linkImport?.cover_url ?? null;
};

export const deleteLinkImport = async (importId: string, userId: string): Promise<void> => {
  await db('recipe_link_imports').where({ id: importId, user_id: userId }).delete();
};
