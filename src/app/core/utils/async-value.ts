import { signal } from '@angular/core';

export class AsyncValue<T> {
  readonly value = signal<T | null>(null);
  readonly error = signal<string | null>(null);
  readonly loading = signal(false);

  private token = 0;

  async run(task: () => Promise<T>): Promise<void> {
    const token = ++this.token;
    this.loading.set(true);
    this.error.set(null);
    try {
      const result = await task();
      if (token === this.token) this.value.set(result);
    } catch (cause) {
      if (token === this.token) {
        this.error.set(cause instanceof Error ? cause.message : 'Request failed');
      }
    } finally {
      if (token === this.token) this.loading.set(false);
    }
  }

  reset(): void {
    this.token++;
    this.value.set(null);
    this.error.set(null);
    this.loading.set(false);
  }
}
