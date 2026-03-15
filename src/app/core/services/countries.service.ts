import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Country } from '../models/entities';

const DATA_URL = '/data/countries.json';

@Injectable({ providedIn: 'root' })
export class CountriesService {
  private readonly http = inject(HttpClient);
  private request: Promise<Country[]> | null = null;

  all(): Promise<Country[]> {
    this.request ??= firstValueFrom(this.http.get<Country[]>(DATA_URL))
      .then((list) =>
        [...list].sort((a, b) => a.name.common.localeCompare(b.name.common)),
      )
      .catch((error) => {
        this.request = null;
        throw error;
      });
    return this.request;
  }
}
