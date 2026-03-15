import { writeFile } from 'node:fs/promises';

const SOURCE =
  'https://cdn.jsdelivr.net/npm/world-countries@5.1.0/countries.json';

const response = await fetch(SOURCE);
if (!response.ok) {
  throw new Error(`Failed to download countries dataset: ${response.status}`);
}

const countries = await response.json();

const trimmed = countries.map((country) => ({
  cca2: country.cca2,
  cca3: country.cca3,
  ccn3: country.ccn3,
  name: {
    common: country.name.common,
    official: country.name.official,
  },
  capital: country.capital,
  region: country.region,
  subregion: country.subregion,
  area: country.area,
  borders: country.borders,
  currencies: country.currencies,
  languages: country.languages,
  idd: country.idd,
  latlng: country.latlng,
  unMember: country.unMember,
  independent: country.independent,
  landlocked: country.landlocked,
}));

await writeFile(
  new URL('../public/data/countries.json', import.meta.url),
  JSON.stringify(trimmed),
);

console.log(`Wrote ${trimmed.length} countries`);
