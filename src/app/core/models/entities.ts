export interface CountryName {
  common: string;
  official: string;
}

export interface Currency {
  name: string;
  symbol: string;
}

export interface Country {
  cca2: string;
  cca3: string;
  ccn3: string;
  name: CountryName;
  capital: string[];
  region: string;
  subregion: string;
  area: number;
  borders: string[];
  currencies: Record<string, Currency> | null;
  languages: Record<string, string> | null;
  idd: { root: string; suffixes: string[] | null };
  latlng: [number, number];
  unMember: boolean;
  independent: boolean;
  landlocked: boolean;
}

export interface WikiSummary {
  extract: string;
  title: string;
  thumbnail: string | null;
  url: string | null;
}

export interface WeatherNow {
  temperature: number;
  apparent: number;
  humidity: number;
  wind: number;
  code: number;
  timezone: string;
}

export interface WeatherDay {
  date: string;
  code: number;
  max: number;
  min: number;
  precipitation: number;
}

export interface WeatherReport {
  now: WeatherNow;
  daily: WeatherDay[];
}

export interface Holiday {
  date: string;
  name: string;
  localName: string;
}

export interface NewsItem {
  title: string;
  url: string;
  domain: string;
  seen: string;
}

export interface FxRates {
  base: string;
  rates: Record<string, number>;
  updated: string;
}
