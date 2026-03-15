import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Country } from '../../core/models/entities';
import { CountriesService } from '../../core/services/countries.service';
import { GeoService, MapShape, WorldGeometry } from '../../core/services/geo.service';
import { PlatformService } from '../../core/services/platform.service';
import { WorldBankService } from '../../core/services/world-bank.service';
import { AsyncValue } from '../../core/utils/async-value';
import { compactNumber } from '../../core/utils/format';
import { CountryPanelComponent } from './country-panel.component';

@Component({
  selector: 'app-world-map',
  imports: [CountryPanelComponent],
  templateUrl: './world-map.component.html',
})
export class WorldMapComponent {
  private readonly geo = inject(GeoService);
  private readonly countriesApi = inject(CountriesService);
  private readonly worldBank = inject(WorldBankService);
  private readonly platform = inject(PlatformService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly c = input<string>();

  readonly world = new AsyncValue<WorldGeometry>();
  readonly countries = new AsyncValue<Country[]>();
  readonly population = new AsyncValue<Record<string, number>>();

  readonly hovered = signal<MapShape | null>(null);
  readonly pointer = signal({ x: 0, y: 0 });
  readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');

  readonly selected = computed(() => {
    const code = this.c()?.toUpperCase();
    if (!code) return null;
    return this.countries.value()?.find((country) => country.cca2 === code) ?? null;
  });

  readonly byCcn3 = computed(
    () =>
      new Map(
        (this.countries.value() ?? []).map((country) => [country.ccn3, country]),
      ),
  );

  readonly byCca3 = computed(
    () =>
      new Map(
        (this.countries.value() ?? []).map((country) => [country.cca3, country]),
      ),
  );

  readonly topPopulous = computed(() => {
    const population = this.population.value();
    if (!population) return [];
    return [...(this.countries.value() ?? [])]
      .map((country) => ({ country, value: population[country.cca3] ?? 0 }))
      .filter((entry) => entry.value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  });

  constructor() {
    afterNextRender(() => {
      void this.world.run(() => this.geo.load());
      void this.countries.run(() => this.countriesApi.all());
      void this.population.run(() => this.worldBank.populationByCountry());
    });
  }

  populationOf(shape: MapShape): number | null {
    const country = this.byCcn3().get(shape.id);
    if (!country) return null;
    return this.population.value()?.[country.cca3] ?? null;
  }

  fillFor(shape: MapShape): string {
    if (this.isSelected(shape)) return '#3d3113';
    if (this.hovered()?.id === shape.id) return '#20252d';
    return '#14171c';
  }

  strokeFor(shape: MapShape): string {
    if (this.isSelected(shape)) return '#f0b429';
    if (this.hovered()?.id === shape.id) return '#3a4049';
    return '#262b33';
  }

  isSelected(shape: MapShape): boolean {
    const country = this.byCcn3().get(shape.id);
    return !!country && country.cca2 === this.selected()?.cca2;
  }

  onPointerMove(event: PointerEvent): void {
    const rect = this.stage().nativeElement.getBoundingClientRect();
    this.pointer.set({ x: event.clientX - rect.left, y: event.clientY - rect.top });
  }

  onShapeClick(shape: MapShape, event: Event): void {
    event.stopPropagation();
    const country = this.byCcn3().get(shape.id);
    if (country) this.openCountry(country);
  }

  openCountry(country: Country): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { c: country.cca2 },
      replaceUrl: true,
    });
  }

  openCountryByCode(code: string): void {
    const country = this.byCca3().get(code) ?? (this.countries.value() ?? []).find((item) => item.cca2 === code);
    if (country) this.openCountry(country);
  }

  closePanel(): void {
    if (!this.selected()) return;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {},
      replaceUrl: true,
    });
  }

  reloadWorld(): void {
    void this.world.run(() => this.geo.load());
  }

  compact(value: number): string {
    return compactNumber(value);
  }

  flag(country: Country): string {
    return `https://flagcdn.com/w20/${country.cca2.toLowerCase()}.png`;
  }
}
