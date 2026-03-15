import { inject, Injectable } from '@angular/core';
import { CachedHttpService } from './cached-http.service';
import { Holiday } from '../models/entities';

interface NagerHoliday {
  date: string;
  localName: string;
  name: string;
  types: string[];
}

const WEEK = 7 * 24 * 60 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class HolidaysService {
  private readonly http = inject(CachedHttpService);
  private readonly cache = new Map<string, Promise<Holiday[]>>();

  upcoming(cca2: string): Promise<Holiday[]> {
    const key = cca2.toLowerCase();
    const cached = this.cache.get(key);
    if (cached) return cached;

    const request = this.fetch(cca2).catch((error) => {
      this.cache.delete(key);
      throw error;
    });
    this.cache.set(key, request);
    return request;
  }

  private async fetch(cca2: string): Promise<Holiday[]> {
    const year = new Date().getFullYear();
    const code = cca2.toUpperCase();
    const [current, next] = await Promise.all([
      this.year(code, year),
      this.year(code, year + 1),
    ]);

    const today = new Date().toISOString().slice(0, 10);
    return [...current, ...next]
      .filter((holiday) => holiday.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 6);
  }

  private year(code: string, year: number): Promise<NagerHoliday[]> {
    const url = `https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`;
    return this.http.get<NagerHoliday[]>(url, WEEK);
  }
}
