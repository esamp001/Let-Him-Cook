import type { Knex } from 'knex';

export const up = async (knex: Knex): Promise<void> => {
  await knex.schema.alterTable('recipe_photos', (table) => {
    // The photo's file name in Cloudflare R2.
    table.string('file_key', 255).nullable();
    // Older photos stay here until "npm run photos:move" has copied them and the copies are checked.
    table.binary('photo').nullable().alter();
  });
};

export const down = async (knex: Knex): Promise<void> => {
  // The photo column stays optional, because photos added after this migration exist only in R2.
  await knex.schema.alterTable('recipe_photos', (table) => {
    table.dropColumn('file_key');
  });
};
