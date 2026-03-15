# Worldview

A world intelligence terminal. Click any country on the map and a dossier opens with its economy, people, health, environment, markets, weather, calendar and live news signals - all from free, public data sources.

Built with Angular 22 (SSR), Tailwind CSS v4, d3-geo and TopoJSON.

## Features

- **Interactive world map** - 177 country shapes rendered from Natural Earth TopoJSON, hover tooltips, click to open a dossier.
- **Country dossier panel** - deep-linkable via `?c=IN`:
  - Key numbers (GDP, GDP per capita, growth, inflation, unemployment, life expectancy)
  - Side-by-side comparison with any other country
  - Ten-year trend sparklines (GDP, population, inflation)
  - Wikipedia overview
  - GDELT news signals
  - FX rates, weather and public holidays
  - Profile (capital, area, languages, currencies, calling code, UN membership)
  - Indicator groups: economy, people, health & education, environment, technology
  - Clickable bordering countries
- **Command search** - press `/` or `Ctrl+K` to jump to any country.
- **Terminal interface** - dense panels, mono numerals, amber-on-charcoal palette.

## Data sources

| Source | Data | Key |
| --- | --- | --- |
| [World Bank Open Data](https://data.worldbank.org/) | 16k+ indicator time series | none |
| [Wikipedia REST API](https://www.mediawiki.org/wiki/API:REST_API) | Country summaries | none |
| [GDELT 2.0](https://www.gdeltproject.org/) | Global news articles and events | none |
| [Open-Meteo](https://open-meteo.com/) | Weather and timezone | none |
| [ExchangeRate API](https://www.exchangerate-api.com/) | FX rates | none |
| [Nager.Date](https://date.nager.at/) | Public holidays | none |
| [world-countries](https://github.com/mledoze/countries) | Country metadata | bundled |
| [world-atlas](https://github.com/topojson/world-atlas) | Map geometry | bundled |

Responses are cached in memory and `localStorage` with per-source TTLs. GDELT requests are throttled to one every ~5 seconds (its published limit) and every panel degrades gracefully when a source is unavailable.

## Development

```bash
pnpm install
pnpm start
```

The dev server runs at `http://localhost:4200`.

```bash
pnpm build        # SSR production build
pnpm test         # unit tests (vitest)
```

Production server:

```bash
node dist/worldview/server/server.mjs
```

## Project structure

```
src/app/
  core/
    models/        # Country, indicators registry, entity types
    services/      # Data sources: World Bank, Wikipedia, GDELT, FX,
                   # weather, holidays, geo projection, HTTP cache
    utils/         # Formatting helpers and async state
  features/
    world-map/     # Map page + country dossier panel
  shared/
    country-search/
    sparkline/
public/data/       # Bundled country metadata and map geometry
scripts/           # Dataset sync script
```

## Refreshing bundled data

```bash
node scripts/sync-countries.mjs
```

Downloads the latest `world-countries` dataset and strips it to the fields the app uses.

## Notes

- Map geometry: Natural Earth (public domain), via `world-atlas`.
- Country metadata: [mledoze/countries](https://github.com/mledoze/countries) (ODbL), via `world-countries`.
- The app renders server-side; all third-party data is fetched in the browser after hydration.
