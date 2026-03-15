import { inject, Injectable } from '@angular/core';
import { CachedHttpService } from './cached-http.service';
import { WikiSummary } from '../models/entities';

interface WikiResponse {
  extract: string;
  title: string;
  thumbnail?: { source: string };
  content_urls?: { desktop?: { page: string } };
}

const WEEK = 7 * 24 * 60 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class WikipediaService {
  private readonly http = inject(CachedHttpService);

  summary(title: string): Promise<WikiSummary> {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}?redirect=true`;
    return this.http.get<WikiResponse>(url, WEEK).then((response) => ({
      extract: response.extract,
      title: response.title,
      thumbnail: response.thumbnail?.source ?? null,
      url: response.content_urls?.desktop?.page ?? null,
    }));
  }
}
