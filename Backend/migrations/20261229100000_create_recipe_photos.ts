import type { Knex } from 'knex';

export const up = async (knex: Knex): Promise<void> => {
  await knex.schema.createTable('recipe_photos', (table) => {
    // One uploaded photo per recipe. Photo links stay in community_recipes.image_url.
    table.uuid('recipe_id').primary().references('id').inTable('community_recipes').onDelete('CASCADE');
    table.binary('photo').notNullable();
    table.timestamps(true, true, true);
  });
};

export const down = async (knex: Knex): Promise<void> => {
  await knex.schema.dropTableIfExists('recipe_photos');
};
