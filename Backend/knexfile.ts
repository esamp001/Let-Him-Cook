import type { Knex } from 'knex';
import dotenv from 'dotenv';

dotenv.config();

const databaseConfig: Knex.Config = {
  client: 'pg',
  connection: process.env.DATABASE_URL,
  migrations: { directory: './migrations' },
  seeds: { directory: './seeds' },
};

// Knex picks the entry that matches NODE_ENV, so the live server needs its own.
const config: Record<string, Knex.Config> = {
  development: databaseConfig,
  production: databaseConfig,
};

export default config;
