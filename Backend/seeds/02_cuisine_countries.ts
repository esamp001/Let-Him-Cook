import type { Knex } from 'knex';

// Starting groups for the cuisine choices. Countries left out, such as Mexico, only match "Any cuisine".
const countriesByCuisine: Record<string, readonly string[]> = {
  filipino: ['Philippines'],
  italian: ['Italy'],
  asian: [
    'Bangladesh', 'Bhutan', 'Brunei', 'Cambodia', 'China', 'Hong Kong', 'India', 'Indonesia', 'Japan', 'Laos', 'Malaysia', 'Maldives', 'Mongolia', 'Myanmar', 'Nepal',
    'North Korea', 'Pakistan', 'Singapore', 'South Korea', 'Sri Lanka', 'Taiwan', 'Thailand', 'Vietnam',
  ],
  western: [
    'Albania', 'Andorra', 'Australia', 'Austria', 'Belarus', 'Belgium', 'Bosnia and Herzegovina', 'Bulgaria', 'Canada', 'Croatia', 'Cyprus', 'Czechia', 'Denmark', 'Estonia', 'Faroe Islands',
    'Finland', 'France', 'Germany', 'Greece', 'Hungary', 'Iceland', 'Ireland', 'Kosovo', 'Latvia', 'Liechtenstein', 'Lithuania', 'Luxembourg', 'Malta', 'Moldova', 'Montenegro', 'Netherlands',
    'New Zealand', 'North Macedonia', 'Norway', 'Poland', 'Portugal', 'Romania', 'Russia', 'San Marino', 'Serbia', 'Slovakia', 'Slovenia', 'Spain', 'Sweden', 'Switzerland', 'Ukraine',
    'United Kingdom', 'United States',
  ],
} as const;

// Adds missing countries only, so a group changed in the database is kept.
export const seed = async (knex: Knex): Promise<void> => {
  const rows = Object.entries(countriesByCuisine).flatMap(([cuisine, countries]) => countries.map((country) => ({ country, cuisine })));

  await knex('cuisine_countries').insert(rows).onConflict('country').ignore();
};
