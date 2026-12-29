import type { Knex } from 'knex';

export const up = async (knex: Knex): Promise<void> => {
  await knex.schema.createTable('cuisine_countries', (table) => {
    // A country name as TheMealDB lists it, and the cuisine choice it belongs to.
    table.string('country', 100).primary();
    table.string('cuisine', 20).notNullable().index();
    table.timestamps(true, true, true);
  });
};

export const down = async (knex: Knex): Promise<void> => {
  await knex.schema.dropTableIfExists('cuisine_countries');
};
