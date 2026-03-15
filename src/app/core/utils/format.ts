import type { Unit } from '../models/indicators';

const compact = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 2,
});

const decimal = new Intl.NumberFormat('en', {
  maximumFractionDigits: 2,
});

export function formatUnit(value: number, unit: Unit, decimals?: number): string {
  const digits =
    decimals === undefined
      ? undefined
      : { minimumFractionDigits: decimals, maximumFractionDigits: decimals };

  switch (unit) {
    case 'usd':
      return `$${compact.format(value)}`;
    case 'usd-short':
      return `$${new Intl.NumberFormat('en', digits).format(value)}`;
    case 'percent':
      return `${new Intl.NumberFormat('en', digits).format(value)}%`;
    case 'years':
      return `${new Intl.NumberFormat('en', digits).format(value)} yrs`;
    case 'per-1000':
      return `${new Intl.NumberFormat('en', digits).format(value)} / 1k`;
    case 'count':
      return compactNumber(value);
    case 'index':
      return new Intl.NumberFormat('en', digits).format(value);
  }
}

export function compactNumber(value: number): string {
  return compact.format(value);
}

export function plainNumber(value: number, decimals = 2): string {
  return value.toLocaleString('en', {
    maximumFractionDigits: decimals,
  });
}

export function formatArea(km2: number): string {
  return `${compact.format(km2)} km²`;
}

export function formatDelta(value: number | null | undefined): string {
  if (value === null || value === undefined) return '--';
  const sign = value > 0 ? '+' : '';
  return `${sign}${decimal.format(value)}%`;
}

export function pctChange(value: number, previous: number): number | null {
  if (!previous) return null;
  return ((value - previous) / previous) * 100;
}

export function shortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date
    .toLocaleDateString('en', { year: 'numeric', month: 'short', day: '2-digit' })
    .toUpperCase();
}

export function gdeltTime(seen: string): string {
  const match = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(seen);
  if (!match) return seen;
  const [, year, month, day, hour, minute] = match;
  const date = new Date(
    Date.UTC(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute)),
  );
  return date
    .toLocaleString('en', {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
    .toUpperCase();
}

export function localTime(timezone: string, now: Date): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(now);
  } catch {
    return '--:--:--';
  }
}

export function localDate(timezone: string, now: Date): string {
  try {
    return new Intl.DateTimeFormat('en', {
      timeZone: timezone,
      weekday: 'short',
      day: '2-digit',
      month: 'short',
    })
      .format(now)
      .toUpperCase();
  } catch {
    return '--';
  }
}

export function utcOffset(timezone: string, now: Date): string {
  try {
    const parts = new Intl.DateTimeFormat('en', {
      timeZone: timezone,
      timeZoneName: 'shortOffset',
    }).formatToParts(now);
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? '';
  } catch {
    return '';
  }
}

export function normalizeTitle(name: string): string {
  return name.replace(/\s*\(.*?\)\s*/g, '').trim();
}

export function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function significant(value: number, digits = 4): string {
  return new Intl.NumberFormat('en', { maximumSignificantDigits: digits }).format(
    value,
  );
}

export function weatherLabel(code: number): string {
  if (code === 0) return 'Clear sky';
  if (code === 1) return 'Mainly clear';
  if (code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code === 45 || code === 48) return 'Fog';
  if (code >= 51 && code <= 57) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code === 85 || code === 86) return 'Snow showers';
  if (code === 95) return 'Thunderstorm';
  if (code === 96 || code === 99) return 'Thunderstorm with hail';
  return 'Unknown';
}

export function weekdayShort(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('en', { weekday: 'short' }).toUpperCase();
}

export function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const next = sorted[base + 1];
  return next !== undefined ? sorted[base] + rest * (next - sorted[base]) : sorted[base];
}
