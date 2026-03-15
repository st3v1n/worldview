import { inject, Injectable } from '@angular/core';
import { CachedHttpService } from './cached-http.service';
import { FxRates } from '../models/entities';

interface ErApiResponse {
  result: string;
  base_code: string;
  rates: Record<string, number>;
  time_last_update_utc: string;
}

const HOUR = 60 * 60 * 1000;
const URL = 'https://open.er-api.com/v6/latest/USD';

@Injectable({ providedIn: 'root' })
export class FxService {
  private readonly http = inject(CachedHttpService);
  private request: Promise<FxRates> | null = null;

  rates(): Promise<FxRates> {
    this.request ??= this.http
      .get<ErApiResponse>(URL, HOUR)
      .then((response) => ({
        base: response.base_code,
        rates: response.rates,
        updated: response.time_last_update_utc,
      }))
      .catch((error) => {
        this.request = null;
        throw error;
      });
    return this.request;
  }
}
