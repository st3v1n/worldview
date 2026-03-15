import { inject, Injectable } from '@angular/core';
import { CachedHttpService } from './cached-http.service';
import { INDICATORS, IndicatorSeries, Series } from '../models/indicators';

interface WorldBankRow {
  indicator: { id: string; value: string };
  countryiso3code: string;
  date: string;
  value: number | null;
}

type WorldBankResponse = [
  { page: number; pages: number; per_page: number; total: number },
  WorldBankRow[],
];

const BASE = 'https://api.worldbank.org/v2';
const DAY = 24 * 60 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class WorldBankService {
  private readonly http = inject(CachedHttpService);
  private readonly countryCache = new Map<string, Promise<IndicatorSeries>>();
  private populationRequest: Promise<Record<string, number>> | null = null;

  countrySeries(cca3: string): Promise<IndicatorSeries> {
    const cached = this.countryCache.get(cca3);
    if (cached) return cached;

    const request = this.fetchSeries(cca3).catch((error) => {
      this.countryCache.delete(cca3);
      throw error;
    });
    this.countryCache.set(cca3, request);
    return request;
  }

  populationByCountry(): Promise<Record<string, number>> {
    this.populationRequest ??= this.fetchLatestAll('SP.POP.TOTL').catch(
      (error) => {
        this.populationRequest = null;
        throw error;
      },
    );
    return this.populationRequest;
  }

  private async fetchSeries(cca3: string): Promise<IndicatorSeries> {
    const entries = await Promise.all(
      INDICATORS.map(async (indicator) => {
        const response = await this.http.get<WorldBankResponse>(
          `${BASE}/country/${cca3}/indicator/${indicator.id}?format=json&per_page=100&date=2013:2025`,
          DAY,
        );
        return [indicator.id, toSeries(response[1])] as const;
      }),
    );
    return Object.fromEntries(
      entries.filter(([, series]) => series.length > 0),
    );
  }

  private async fetchLatestAll(indicator: string): Promise<Record<string, number>> {
    const response = await this.http.get<WorldBankResponse>(
      `${BASE}/country/all/indicator/${indicator}?format=json&per_page=500&date=2021:2025`,
      DAY,
    );

    const latest = new Map<string, { year: number; value: number }>();
    for (const row of response[1] ?? []) {
      if (row.value === null || !row.countryiso3code) continue;
      const year = Number(row.date);
      const current = latest.get(row.countryiso3code);
      if (!current || year > current.year) {
        latest.set(row.countryiso3code, { year, value: row.value });
      }
    }
    return Object.fromEntries(
      [...latest].map(([code, item]) => [code, item.value]),
    );
  }
}

function toSeries(rows: WorldBankRow[] | undefined): Series {
  return (rows ?? [])
    .filter((row) => row.value !== null)
    .map((row) => ({ year: Number(row.date), value: row.value as number }))
    .sort((a, b) => a.year - b.year);
}
