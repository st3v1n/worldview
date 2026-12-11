import {
  afterNextRender,
  Component,
  computed,
  effect,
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
import { CountryWorkspaceComponent } from './country-workspace.component';

interface MapView {
  x: number;
  y: number;
  k: number;
}

const IDENTITY_VIEW: MapView = { x: 0, y: 0, k: 1 };
const VIEWBOX_WIDTH = 960;
const VIEWBOX_HEIGHT = 470;
const MAX_ZOOM = 8;

@Component({
  selector: 'app-world-map',
  imports: [CountryWorkspaceComponent],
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
  readonly view = signal<MapView>(IDENTITY_VIEW);
  readonly animated = signal(false);
  readonly chromeHidden = signal(false);
  readonly railOpen = signal(true);
  readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');
  readonly mapSvg = viewChild.required<ElementRef<SVGSVGElement>>('map');

  readonly mapTransform = computed(() => {
    const view = this.view();
    return `translate(${view.x.toFixed(1)}px, ${view.y.toFixed(1)}px) scale(${view.k.toFixed(3)})`;
  });

  readonly selected = computed(() => {
    const code = this.c()?.toUpperCase();
    if (!code) return null;
    return this.countries.value()?.find((country) => country.cca2 === code) ?? null;
  });

  readonly byCcn3 = computed(
    () => new Map((this.countries.value() ?? []).map((country) => [country.ccn3, country])),
  );

  readonly byCca3 = computed(
    () => new Map((this.countries.value() ?? []).map((country) => [country.cca3, country])),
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

  private dragging = false;

  constructor() {
    afterNextRender(() => {
      void this.world.run(() => this.geo.load());
      void this.countries.run(() => this.countriesApi.all());
      void this.population.run(() => this.worldBank.populationByCountry());
    });

    effect(() => {
      if (!this.platform.isBrowser) return;
      const country = this.selected();
      const geometry = this.world.value();
      if (!country || !geometry) {
        this.view.set(IDENTITY_VIEW);
        return;
      }
      const shape = geometry.shapes.find((item) => item.id === country.ccn3);
      if (!shape) return;
      requestAnimationFrame(() => this.focusOn(shape.id));
    });
  }

  toggleChrome(): void {
    this.chromeHidden.update((hidden) => !hidden);
  }

  randomCountry(): void {
    const list = (this.countries.value() ?? []).filter(
      (country) => country.cca2 !== this.selected()?.cca2,
    );
    if (!list.length) return;
    const pick = list[Math.floor(Math.random() * list.length)];
    this.chromeHidden.set(false);
    this.openCountry(pick);
  }

  zoomBy(factor: number): void {
    const old = this.view();
    const k = Math.min(MAX_ZOOM, Math.max(1, old.k * factor));
    const anchorX = VIEWBOX_WIDTH / 2;
    const anchorY = VIEWBOX_HEIGHT / 2;
    const worldX = (anchorX - old.x) / old.k;
    const worldY = (anchorY - old.y) / old.k;
    this.view.set(this.clampView({ k, x: anchorX - worldX * k, y: anchorY - worldY * k }));
  }

  resetView(): void {
    this.animate();
    this.view.set(IDENTITY_VIEW);
  }

  onWheel(event: WheelEvent): void {
    event.preventDefault();
    const rect = this.stage().nativeElement.getBoundingClientRect();
    const unit = this.unitScale(rect);
    const offsetX = (rect.width - VIEWBOX_WIDTH * unit) / 2;
    const offsetY = (rect.height - VIEWBOX_HEIGHT * unit) / 2;
    const anchorX = (event.clientX - rect.left - offsetX) / unit;
    const anchorY = (event.clientY - rect.top - offsetY) / unit;

    const old = this.view();
    const k = Math.min(MAX_ZOOM, Math.max(1, old.k * Math.exp(-event.deltaY * 0.0015)));
    const worldX = (anchorX - old.x) / old.k;
    const worldY = (anchorY - old.y) / old.k;
    this.view.set(this.clampView({ k, x: anchorX - worldX * k, y: anchorY - worldY * k }));
  }

  onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    const startX = event.clientX;
    const startY = event.clientY;
    const startView = this.view();
    this.dragging = false;

    const move = (moveEvent: PointerEvent) => {
      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      if (!this.dragging && Math.hypot(dx, dy) < 4) return;
      this.dragging = true;
      const rect = this.stage().nativeElement.getBoundingClientRect();
      const unit = this.unitScale(rect);
      this.view.set(
        this.clampView({
          k: startView.k,
          x: startView.x + dx / unit,
          y: startView.y + dy / unit,
        }),
      );
    };

    const up = () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      setTimeout(() => (this.dragging = false));
    };

    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', up);
  }

  onPointerMove(event: PointerEvent): void {
    const rect = this.stage().nativeElement.getBoundingClientRect();
    this.pointer.set({
      x: Math.min(event.clientX - rect.left, rect.width - 250),
      y: Math.min(event.clientY - rect.top, rect.height - 80),
    });
  }

  onShapeClick(shape: MapShape, event: Event): void {
    event.stopPropagation();
    if (this.dragging) return;
    const country = this.byCcn3().get(shape.id);
    if (!country) return;
    this.chromeHidden.set(false);
    this.openCountry(country);
  }

  onBackgroundClick(): void {
    if (this.dragging) return;
    this.closePanel();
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

  openCountry(country: Country): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { c: country.cca2 },
      replaceUrl: true,
    });
  }

  openCountryByCode(code: string): void {
    const country =
      this.byCca3().get(code) ?? (this.countries.value() ?? []).find((item) => item.cca2 === code);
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

  private focusOn(shapeId: string): void {
    const path = this.mapSvg().nativeElement.querySelector<SVGPathElement>(
      `path[data-id="${shapeId}"]`,
    );
    if (!path) return;
    const box = path.getBBox();
    if (!box.width || !box.height) return;

    const k = Math.min(4, Math.max(1.15, Math.min(620 / box.width, 330 / box.height)));
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    this.animate();
    this.view.set(
      this.clampView({
        k,
        x: VIEWBOX_WIDTH / 2 - cx * k,
        y: VIEWBOX_HEIGHT / 2 - cy * k,
      }),
    );
  }

  private animate(): void {
    this.animated.set(true);
    setTimeout(() => this.animated.set(false), 650);
  }

  private unitScale(rect: DOMRect): number {
    return Math.min(rect.width / VIEWBOX_WIDTH, rect.height / VIEWBOX_HEIGHT);
  }

  private clampView(view: MapView): MapView {
    const k = Math.min(MAX_ZOOM, Math.max(1, view.k));
    return {
      k,
      x: Math.min(0, Math.max(VIEWBOX_WIDTH - VIEWBOX_WIDTH * k, view.x)),
      y: Math.min(0, Math.max(VIEWBOX_HEIGHT - VIEWBOX_HEIGHT * k, view.y)),
    };
  }
}
