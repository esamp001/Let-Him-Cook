import type { Knex } from 'knex';

export const up = async (knex: Knex): Promise<void> => {
  await knex.schema.alterTable('community_recipe_ingredients', (table) => {
    // The drawing chosen while checking the draft. Empty means cooking mode finds one from the name.
    table.string('drawing', 40).nullable();
  });
};

export const down = async (knex: Knex): Promise<void> => {
  await knex.schema.alterTable('community_recipe_ingredients', (table) => {
    table.dropColumn('drawing');
  });
};
