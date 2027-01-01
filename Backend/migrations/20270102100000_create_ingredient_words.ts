import type { Knex } from 'knex';

export const up = async (knex: Knex): Promise<void> => {
  await knex.schema.createTable('ingredient_words', (table) => {
    // A whole ingredient name, in lowercase and without accents, that the app could not recognize.
    table.string('word', 200).primary();
    table.string('status', 16).notNullable().defaultTo('requested').index();
    table.uuid('decided_by_user_id').nullable().references('id').inTable('users').onDelete('SET NULL');
    table.timestamp('decided_at', { useTz: true }).nullable();
    table.timestamps(true, true, true);
  });

  // Knex's schema builder has no named check constraint for a fixed list of values.
  await knex.raw(`
    ALTER TABLE ingredient_words
    ADD CONSTRAINT ingredient_words_status_check
    CHECK (status IN ('requested', 'not_food', 'food'));
  `);

  await knex.schema.createTable('ingredient_word_requests', (table) => {
    table.string('word', 200).notNullable().references('word').inTable('ingredient_words').onDelete('CASCADE');
    table.uuid('user_id').notNullable().references('id').inTable('users').onDelete('CASCADE').index();
    table.timestamps(true, true, true);

    table.primary(['word', 'user_id']);
  });
};

export const down = async (knex: Knex): Promise<void> => {
  await knex.schema.dropTableIfExists('ingredient_word_requests');
  await knex.schema.dropTableIfExists('ingredient_words');
};
