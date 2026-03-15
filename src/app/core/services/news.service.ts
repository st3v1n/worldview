import { inject, Injectable } from '@angular/core';
import { CachedHttpService } from './cached-http.service';
import { NewsItem } from '../models/entities';

interface GdeltArticle {
  title: string;
  url: string;
  domain: string;
  seendate: string;
}

interface GdeltResponse {
  articles?: GdeltArticle[];
}

const MIN_INTERVAL = 5500;
const TTL = 15 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class NewsService {
  private readonly http = inject(CachedHttpService);
  private readonly cache = new Map<string, Promise<NewsItem[]>>();
  private queue: Promise<unknown> = Promise.resolve();
  private lastRequest = 0;

  countryNews(countryName: string): Promise<NewsItem[]> {
    const key = countryName.toLowerCase();
    const cached = this.cache.get(key);
    if (cached) return cached;

    const request = this.fetch(countryName).catch((error) => {
      this.cache.delete(key);
      throw error;
    });
    this.cache.set(key, request);
    return request;
  }

  private fetch(countryName: string): Promise<NewsItem[]> {
    const query = `"${countryName}" sourcelang:english`;
    const url =
      'https://api.gdeltproject.org/api/v2/doc/doc' +
      `?query=${encodeURIComponent(query)}&mode=artlist&maxrecords=10&format=json&sort=datedesc`;

    return this.schedule(() => this.http.get<GdeltResponse>(url, TTL)).then(
      (response) =>
        (response.articles ?? []).map((article) => ({
          title: article.title,
          url: article.url,
          domain: article.domain,
          seen: article.seendate,
        })),
    );
  }

  private schedule<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(async () => {
      const wait = Math.max(0, this.lastRequest + MIN_INTERVAL - Date.now());
      if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
      this.lastRequest = Date.now();
      return task();
    });
    this.queue = run.catch(() => undefined);
    return run;
  }
}
