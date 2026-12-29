import type { Knex } from 'knex';

export const up = async (knex: Knex): Promise<void> => {
  await knex.schema.createTable('recipe_link_imports', (table) => {
    table.uuid('id').primary();
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE');
    // Only the link and its cost are kept, never the caption or speech.
    table.string('source_url', 2048).notNullable();
    table.integer('credits_used').notNullable().defaultTo(0);
    table.timestamps(true, true, true);

    // timestamps(true, true, true) creates camelCase createdAt and updatedAt columns.
    table.index(['user_id', 'createdAt']);
  });
};

export const down = async (knex: Knex): Promise<void> => {
  await knex.schema.dropTableIfExists('recipe_link_imports');
};
