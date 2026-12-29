import { db } from '../../database/knex.js';

export const listCuisineCountries = async (cuisine: string): Promise<string[]> => {
  return db('cuisine_countries').where({ cuisine }).pluck<string[]>('country');
};
