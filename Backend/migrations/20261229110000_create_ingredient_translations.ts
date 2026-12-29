import type { Knex } from 'knex';

export const up = async (knex: Knex): Promise<void> => {
  await knex.schema.createTable('ingredient_translations', (table) => {
    // One lowercase word from a published recipe. An empty list means the dictionary has no Tagalog entry for it.
    table.string('word', 200).primary();
    table.jsonb('english_names').notNullable();
    table.timestamps(true, true, true);
  });
};

export const down = async (knex: Knex): Promise<void> => {
  await knex.schema.dropTableIfExists('ingredient_translations');
};
