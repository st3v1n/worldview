import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { PlatformService } from './platform.service';

interface CacheEntry<T> {
  expires: number;
  value: T;
}

const NAMESPACE = 'wv:cache:';

@Injectable({ providedIn: 'root' })
export class CachedHttpService {
  private readonly http = inject(HttpClient);
  private readonly platform = inject(PlatformService);
  private readonly memory = new Map<string, CacheEntry<unknown>>();
  private readonly inflight = new Map<string, Promise<unknown>>();

  get<T>(url: string, ttlMs: number): Promise<T> {
    const cached = this.read<T>(url);
    if (cached) return Promise.resolve(cached.value);

    const pending = this.inflight.get(url);
    if (pending) return pending as Promise<T>;

    const request = firstValueFrom(this.http.get<T>(url))
      .then((value) => {
        this.write(url, value, ttlMs);
        return value;
      })
      .finally(() => this.inflight.delete(url));

    this.inflight.set(url, request);
    return request;
  }

  getText(url: string, ttlMs: number): Promise<string> {
    return this.get<string>(url, ttlMs);
  }

  private read<T>(url: string): CacheEntry<T> | null {
    const inMemory = this.memory.get(url);
    if (inMemory && inMemory.expires > Date.now()) {
      return inMemory as CacheEntry<T>;
    }
    this.memory.delete(url);

    if (!this.platform.isBrowser) return null;

    try {
      const raw = localStorage.getItem(NAMESPACE + url);
      if (!raw) return null;
      const entry = JSON.parse(raw) as CacheEntry<T>;
      if (entry.expires <= Date.now()) {
        localStorage.removeItem(NAMESPACE + url);
        return null;
      }
      this.memory.set(url, entry);
      return entry;
    } catch {
      return null;
    }
  }

  private write<T>(url: string, value: T, ttlMs: number): void {
    const entry: CacheEntry<T> = { expires: Date.now() + ttlMs, value };
    this.memory.set(url, entry);
    if (!this.platform.isBrowser) return;
    try {
      localStorage.setItem(NAMESPACE + url, JSON.stringify(entry));
    } catch {
      // Storage full or unavailable: memory cache still applies.
    }
  }
}
