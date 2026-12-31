import type { Knex } from 'knex';

export const up = async (knex: Knex): Promise<void> => {
  await knex.schema.alterTable('recipe_link_imports', (table) => {
    // The cover's address at TikTok. It expires, so the picture is copied to R2 when the recipe is saved.
    table.string('cover_url', 2_048).nullable();
  });

  await knex.schema.alterTable('community_recipes', (table) => {
    // True while the photo is the cover of the TikTok in source_url, so the creator gets credit.
    table.boolean('is_tiktok_cover').notNullable().defaultTo(false);
  });
};

export const down = async (knex: Knex): Promise<void> => {
  await knex.schema.alterTable('community_recipes', (table) => {
    table.dropColumn('is_tiktok_cover');
  });

  await knex.schema.alterTable('recipe_link_imports', (table) => {
    table.dropColumn('cover_url');
  });
};
