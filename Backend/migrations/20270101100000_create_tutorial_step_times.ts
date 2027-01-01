import type { Knex } from 'knex';

export const up = async (knex: Knex): Promise<void> => {
  await knex.schema.createTable('tutorial_step_times', (table) => {
    // TheMealDB's number. Its recipes are not stored here, so there is no foreign key.
    table.string('meal_id', 10).notNullable();
    table.integer('step_position').notNullable();
    table.string('video_id', 11).notNullable();
    // TheMealDB can change a recipe. A time is only used while the step's text is still the same.
    table.text('step_text').notNullable();
    table.decimal('start_seconds', 6, 1).notNullable();
    table.timestamps(true, true, true);
    table.primary(['meal_id', 'step_position']);
  });
};

export const down = async (knex: Knex): Promise<void> => {
  await knex.schema.dropTableIfExists('tutorial_step_times');
};
