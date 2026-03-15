import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { fromEvent } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Country } from '../../core/models/entities';
import { CountriesService } from '../../core/services/countries.service';
import { PlatformService } from '../../core/services/platform.service';
import { AsyncValue } from '../../core/utils/async-value';

@Component({
  selector: 'app-country-search',
  template: `
    <div class="relative">
      <div
        class="flex h-8 w-40 items-center gap-2 border border-line bg-panel-2 px-2.5 transition-colors focus-within:border-accent-dim sm:w-64"
      >
        <svg
          class="h-3.5 w-3.5 shrink-0 text-ink-3"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          #input
          type="text"
          class="w-full min-w-0 bg-transparent text-xs text-ink outline-none placeholder:text-ink-3"
          placeholder="Search country"
          [value]="query()"
          (input)="onInput($event)"
          (focus)="open.set(true)"
          (keydown)="onKeydown($event)"
          role="combobox"
          aria-label="Search countries"
          [attr.aria-expanded]="open()"
          aria-controls="country-search-results"
          autocomplete="off"
          spellcheck="false"
        />
        <span class="kbd hidden shrink-0 sm:inline">/</span>
      </div>

      @if (open()) {
        <div
          id="country-search-results"
          class="absolute right-0 top-full z-50 mt-1 w-72 border border-line bg-panel shadow-2xl sm:w-80"
          role="listbox"
        >
          @if (countries.loading() && !countries.value()) {
            <div class="space-y-1 p-2">
              @for (row of [1, 2, 3, 4]; track row) {
                <div class="skeleton h-7 w-full"></div>
              }
            </div>
          } @else {
            @for (country of results(); track country.cca2; let index = $index) {
              <button
                type="button"
                role="option"
                [attr.aria-selected]="index === active()"
                class="flex w-full items-center gap-2.5 px-2.5 py-1.5 text-left"
                [class.bg-panel-2]="index === active()"
                (mouseenter)="active.set(index)"
                (click)="choose(country)"
              >
                <img
                  [src]="flag(country)"
                  alt=""
                  class="h-3 w-[18px] shrink-0 border border-line object-cover"
                />
                <span class="num w-6 shrink-0 text-[10px] text-ink-3">{{ country.cca2 }}</span>
                <span class="truncate text-xs text-ink">{{ country.name.common }}</span>
                <span class="label ml-auto hidden shrink-0 sm:inline">{{ country.region }}</span>
              </button>
            } @empty {
              <div class="px-3 py-3 text-xs text-ink-3">
                @if (countries.error()) {
                  Country index unavailable.
                  <button type="button" class="text-accent underline" (click)="reload()">
                    Retry
                  </button>
                } @else {
                  No matches for "{{ query() }}"
                }
              </div>
            }
          }
        </div>
      }
    </div>
  `,
})
export class CountrySearchComponent {
  private readonly countriesApi = inject(CountriesService);
  private readonly router = inject(Router);
  private readonly platform = inject(PlatformService);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

  readonly countries = new AsyncValue<Country[]>();
  readonly query = signal('');
  readonly open = signal(false);
  readonly active = signal(0);

  readonly results = computed(() => {
    const list = this.countries.value() ?? [];
    const needle = this.query().trim().toLowerCase();
    if (!needle) {
      return list.slice(0, 8);
    }
    return list
      .filter(
        (country) =>
          country.name.common.toLowerCase().includes(needle) ||
          country.cca2.toLowerCase() === needle ||
          country.cca3.toLowerCase() === needle ||
          country.capital.some((capital) => capital.toLowerCase().includes(needle)),
      )
      .slice(0, 8);
  });

  constructor() {
    afterNextRender(() => {
      void this.countries.run(() => this.countriesApi.all());
    });

    if (this.platform.isBrowser) {
      fromEvent<KeyboardEvent>(this.document, 'keydown')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((event) => {
          const target = event.target as HTMLElement | null;
          const typing =
            target?.tagName === 'INPUT' ||
            target?.tagName === 'TEXTAREA' ||
            target?.isContentEditable === true;
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
            event.preventDefault();
            this.open.set(true);
            this.input().nativeElement.focus();
          } else if (event.key === '/' && !typing) {
            event.preventDefault();
            this.open.set(true);
            this.input().nativeElement.focus();
          }
        });

      fromEvent<PointerEvent>(this.document, 'pointerdown')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((event) => {
          if (!this.host.nativeElement.contains(event.target as Node)) {
            this.open.set(false);
          }
        });
    }
  }

  flag(country: Country): string {
    return `https://flagcdn.com/w20/${country.cca2.toLowerCase()}.png`;
  }

  onInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.active.set(0);
    this.open.set(true);
  }

  onKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.active.update((index) => Math.min(index + 1, this.results().length - 1));
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.active.update((index) => Math.max(index - 1, 0));
        break;
      case 'Enter': {
        const country = this.results()[this.active()];
        if (country) this.choose(country);
        break;
      }
      case 'Escape':
        this.open.set(false);
        (event.target as HTMLElement).blur();
        break;
    }
  }

  choose(country: Country): void {
    this.open.set(false);
    this.query.set('');
    void this.router.navigate(['/'], { queryParams: { c: country.cca2 } });
  }

  reload(): void {
    void this.countries.run(() => this.countriesApi.all());
  }
}
