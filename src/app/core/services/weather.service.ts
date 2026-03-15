import { inject, Injectable } from '@angular/core';
import { CachedHttpService } from './cached-http.service';
import { WeatherReport } from '../models/entities';

interface OpenMeteoResponse {
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weather_code: number;
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: (number | null)[];
  };
  timezone: string;
}

const HALF_HOUR = 30 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class WeatherService {
  private readonly http = inject(CachedHttpService);
  private readonly cache = new Map<string, Promise<WeatherReport>>();

  weather(lat: number, lng: number): Promise<WeatherReport> {
    const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
    const cached = this.cache.get(key);
    if (cached) return cached;

    const url =
      'https://api.open-meteo.com/v1/forecast' +
      `?latitude=${lat}&longitude=${lng}` +
      '&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code' +
      '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
      '&timezone=auto&forecast_days=7';

    const request = this.http
      .get<OpenMeteoResponse>(url, HALF_HOUR)
      .then((response) => ({
        now: {
          temperature: response.current.temperature_2m,
          apparent: response.current.apparent_temperature,
          humidity: response.current.relative_humidity_2m,
          wind: response.current.wind_speed_10m,
          code: response.current.weather_code,
          timezone: response.timezone,
        },
        daily: response.daily.time.map((date, index) => ({
          date,
          code: response.daily.weather_code[index],
          max: response.daily.temperature_2m_max[index],
          min: response.daily.temperature_2m_min[index],
          precipitation: response.daily.precipitation_probability_max[index] ?? 0,
        })),
      }))
      .catch((error) => {
        this.cache.delete(key);
        throw error;
      });

    this.cache.set(key, request);
    return request;
  }
}
