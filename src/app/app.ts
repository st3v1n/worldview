import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { CountrySearchComponent } from './shared/country-search/country-search.component';
import { PlatformService } from './core/services/platform.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, CountrySearchComponent],
  templateUrl: './app.html',
})
export class App {
  private readonly platform = inject(PlatformService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly now = signal(new Date());

  readonly utc = computed(() => `${this.now().toISOString().slice(11, 19)} UTC`);

  constructor() {
    if (this.platform.isBrowser) {
      const timer = setInterval(() => this.now.set(new Date()), 1000);
      this.destroyRef.onDestroy(() => clearInterval(timer));
    }
  }
}
