import type { Knex } from 'knex';

export const up = async (knex: Knex): Promise<void> => {
  await knex.schema.alterTable('community_recipe_steps', (table) => {
    // When the step starts in the recipe's TikTok. Empty until the owner marks it.
    table.decimal('video_start_seconds', 6, 1).nullable();
  });
};

export const down = async (knex: Knex): Promise<void> => {
  await knex.schema.alterTable('community_recipe_steps', (table) => {
    table.dropColumn('video_start_seconds');
  });
};
