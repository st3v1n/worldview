import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { fromEvent } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  Country,
  FxRates,
  Holiday,
  NewsItem,
  WeatherReport,
  WikiSummary,
} from '../../core/models/entities';
import { INDICATOR_MAP, IndicatorSeries, Series } from '../../core/models/indicators';
import { FxService } from '../../core/services/fx.service';
import { HolidaysService } from '../../core/services/holidays.service';
import { NewsService } from '../../core/services/news.service';
import { PlatformService } from '../../core/services/platform.service';
import { WeatherService } from '../../core/services/weather.service';
import { WikipediaService } from '../../core/services/wikipedia.service';
import { WorldBankService } from '../../core/services/world-bank.service';
import { AsyncValue } from '../../core/utils/async-value';
import {
  formatArea,
  formatUnit,
  gdeltTime,
  localDate,
  localTime,
  shortDate,
  significant,
  utcOffset,
  weatherLabel,
  weekdayShort,
} from '../../core/utils/format';
import { SectionComponent } from '../../shared/section/section.component';
import { SparklineComponent } from '../../shared/sparkline/sparkline.component';
import { WindowComponent } from '../../shared/window/window.component';

const KPI_PICKS = [
  'NY.GDP.MKTP.CD',
  'NY.GDP.PCAP.CD',
  'NY.GDP.MKTP.KD.ZG',
  'FP.CPI.TOTL.ZG',
  'SL.UEM.TOTL.ZS',
  'SP.DYN.LE00.IN',
];

const TRENDS = [
  { label: 'GDP', id: 'NY.GDP.MKTP.CD', color: '#f0b429' },
  { label: 'POPULATION', id: 'SP.POP.TOTL', color: '#6cb6ff' },
  { label: 'INFLATION', id: 'FP.CPI.TOTL.ZG', color: '#f47067' },
];

const SECTIONS: { title: string; ids: string[] }[] = [
  {
    title: 'Economy',
    ids: ['NE.EXP.GNFS.ZS', 'NE.IMP.GNFS.ZS', 'BX.KLT.DINV.CD.WD'],
  },
  {
    title: 'People',
    ids: [
      'SP.POP.TOTL',
      'EN.POP.DNST',
      'SP.URB.TOTL.IN.ZS',
      'SP.POP.0014.TO.ZS',
      'SP.POP.65UP.TO.ZS',
      'SP.DYN.TFRT.IN',
    ],
  },
  {
    title: 'Health & Education',
    ids: ['SH.XPD.CHEX.GD.ZS', 'SH.MED.PHYS.ZS', 'SE.ADT.LITR.ZS', 'SE.PRM.NENR', 'SH.DYN.MORT'],
  },
  {
    title: 'Environment',
    ids: ['EN.ATM.CO2E.PC', 'AG.LND.FRST.ZS', 'EG.FEC.RNEW.ZS', 'EG.ELC.RNEW.ZS'],
  },
  { title: 'Technology', ids: ['IT.NET.USER.ZS', 'IT.CEL.SETS.P2'] },
];

const COMPARE_IDS = [
  'SP.POP.TOTL',
  'NY.GDP.MKTP.CD',
  'NY.GDP.PCAP.CD',
  'NY.GDP.MKTP.KD.ZG',
  'FP.CPI.TOTL.ZG',
  'SL.UEM.TOTL.ZS',
  'SP.DYN.LE00.IN',
];

export type ModuleId =
  | 'key'
  | 'signals'
  | 'overview'
  | 'trends'
  | 'compare'
  | 'markets'
  | 'weather'
  | 'calendar'
  | 'profile'
  | 'indicators'
  | 'borders';

interface WorkspaceWindow {
  id: ModuleId;
  x: number;
  y: number;
  width: number;
}

const MODULES: { id: ModuleId; label: string }[] = [
  { id: 'key', label: 'Key' },
  { id: 'signals', label: 'Signals' },
  { id: 'overview', label: 'Overview' },
  { id: 'trends', label: 'Trends' },
  { id: 'compare', label: 'Compare' },
  { id: 'markets', label: 'Markets' },
  { id: 'weather', label: 'Weather' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'profile', label: 'Profile' },
  { id: 'indicators', label: 'Indicators' },
  { id: 'borders', label: 'Borders' },
];

const WIDTHS: Partial<Record<ModuleId, number>> = {
  signals: 340,
  compare: 360,
  indicators: 360,
};

@Component({
  selector: 'app-country-workspace',
  imports: [SparklineComponent, SectionComponent, WindowComponent],
  templateUrl: './country-workspace.component.html',
})
export class CountryWorkspaceComponent {
  readonly country = input.required<Country>();
  readonly countryLookup = input<Map<string, Country>>(new Map());
  readonly closed = output<void>();
  readonly countrySelected = output<string>();

  private readonly bank = inject(WorldBankService);
  private readonly wiki = inject(WikipediaService);
  private readonly newsApi = inject(NewsService);
  private readonly fxApi = inject(FxService);
  private readonly weatherApi = inject(WeatherService);
  private readonly holidaysApi = inject(HolidaysService);
  private readonly platform = inject(PlatformService);
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly stage = viewChild.required<ElementRef<HTMLElement>>('stage');

  readonly modules = MODULES;
  readonly windows = signal<WorkspaceWindow[]>([]);
  readonly readerArticle = signal<NewsItem | null>(null);

  readonly series = new AsyncValue<IndicatorSeries>();
  readonly summary = new AsyncValue<WikiSummary>();
  readonly news = new AsyncValue<NewsItem[]>();
  readonly fx = new AsyncValue<FxRates>();
  readonly weather = new AsyncValue<WeatherReport>();
  readonly holidays = new AsyncValue<Holiday[]>();
  readonly compareSeries = new AsyncValue<IndicatorSeries>();
  readonly compareCode = signal('');
  readonly now = signal(new Date());

  private size = { width: 1200, height: 640 };

  readonly timezone = computed(() => this.weather.value()?.now.timezone ?? 'UTC');
  readonly clock = computed(() => localTime(this.timezone(), this.now()));
  readonly day = computed(() => localDate(this.timezone(), this.now()));
  readonly offset = computed(() => utcOffset(this.timezone(), this.now()));

  readonly capital = computed(() => this.country().capital[0] ?? '--');
  readonly coords = computed(() => this.country().latlng);
  readonly currencies = computed(() => Object.entries(this.country().currencies ?? {}));
  readonly languages = computed(() => Object.values(this.country().languages ?? {}));
  readonly callingCode = computed(() => {
    const idd = this.country().idd;
    return `${idd.root}${idd.suffixes?.[0] ?? ''}`;
  });

  readonly kpis = computed(() => {
    const data = this.series.value() ?? {};
    return KPI_PICKS.map((id) => {
      const indicator = INDICATOR_MAP.get(id);
      const latest = last(data[id]);
      return {
        label: indicator?.short ?? id,
        value:
          indicator && latest ? formatUnit(latest.value, indicator.unit, indicator.decimals) : '--',
        year: latest ? String(latest.year) : 'NO DATA',
      };
    });
  });

  readonly trends = computed(() => {
    const data = this.series.value() ?? {};
    return TRENDS.map((trend) => {
      const series: Series = data[trend.id] ?? [];
      const indicator = INDICATOR_MAP.get(trend.id);
      const latest = last(series);
      return {
        ...trend,
        series,
        latest:
          indicator && latest ? formatUnit(latest.value, indicator.unit, indicator.decimals) : '--',
      };
    }).filter((trend) => trend.series.length > 1);
  });

  readonly sections = computed(() => {
    const data = this.series.value() ?? {};
    return SECTIONS.map((section) => ({
      title: section.title,
      rows: section.ids
        .map((id) => {
          const indicator = INDICATOR_MAP.get(id);
          const latest = last(data[id]);
          return {
            label: indicator?.short ?? id,
            value:
              indicator && latest
                ? formatUnit(latest.value, indicator.unit, indicator.decimals)
                : '--',
            year: latest ? String(latest.year) : null,
          };
        })
        .filter((row) => row.year !== null),
    })).filter((section) => section.rows.length > 0);
  });

  readonly borderCountries = computed(() => {
    const lookup = this.countryLookup();
    return this.country()
      .borders.map((code) => lookup.get(code))
      .filter((border): border is Country => border !== undefined);
  });

  readonly compareOptions = computed(() =>
    [...this.countryLookup().values()]
      .filter((country) => country.cca3 !== this.country().cca3)
      .sort((a, b) => a.name.common.localeCompare(b.name.common)),
  );

  readonly markets = computed(() => {
    const rates = this.fx.value()?.rates ?? {};
    return this.currencies().map(([code, currency]) => {
      const rate = rates[code] ?? null;
      return {
        code,
        name: currency.name,
        symbol: currency.symbol,
        rate,
        inverse: rate ? 1 / rate : null,
      };
    });
  });

  readonly compareRows = computed(() => {
    const mine = this.series.value() ?? {};
    const other = this.compareSeries.value() ?? {};
    return COMPARE_IDS.map((id) => {
      const indicator = INDICATOR_MAP.get(id);
      const a = last(mine[id]);
      const b = last(other[id]);
      const delta =
        a && b && a.value !== 0 ? ((b.value - a.value) / Math.abs(a.value)) * 100 : null;
      return {
        label: indicator?.short ?? id,
        a: indicator && a ? formatUnit(a.value, indicator.unit, indicator.decimals) : '--',
        b: indicator && b ? formatUnit(b.value, indicator.unit, indicator.decimals) : '--',
        delta,
        deltaLabel: delta === null ? '--' : `${delta > 0 ? '+' : ''}${delta.toFixed(1)}%`,
      };
    });
  });

  readonly readerRelated = computed(() => {
    const current = this.readerArticle();
    return (this.news.value() ?? []).filter((item) => item.url !== current?.url).slice(0, 5);
  });

  constructor() {
    afterNextRender(() => {
      const rect = this.stage().nativeElement.getBoundingClientRect();
      this.size = { width: rect.width, height: rect.height };
      this.windows.set(this.defaultLayout());
    });

    if (this.platform.isBrowser) {
      const timer = setInterval(() => this.now.set(new Date()), 1000);
      this.destroyRef.onDestroy(() => clearInterval(timer));

      fromEvent<KeyboardEvent>(this.document, 'keydown')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((event) => {
          if (event.key !== 'Escape') return;
          const target = event.target as HTMLElement | null;
          if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
          if (this.readerArticle()) {
            this.readerArticle.set(null);
          } else {
            this.closed.emit();
          }
        });
    }

    effect(() => {
      if (!this.platform.isBrowser) return;
      const country = this.country();

      void this.series.run(() => this.bank.countrySeries(country.cca3));
      void this.summary.run(() => this.wiki.summary(country.name.common));
      void this.news.run(() => this.newsApi.countryNews(country.name.common));
      void this.fx.run(() => this.fxApi.rates());
      void this.holidays.run(() => this.holidaysApi.upcoming(country.cca2));

      const coords = this.coords();
      void this.weather.run(() => this.weatherApi.weather(coords[0], coords[1]));

      const compare = this.compareCode();
      if (!compare) {
        this.compareSeries.reset();
      } else if (compare === country.cca3) {
        this.compareCode.set('');
        this.compareSeries.reset();
      } else {
        void this.compareSeries.run(() => this.bank.countrySeries(compare));
      }
    });
  }

  isOpen(id: ModuleId): boolean {
    return this.windows().some((windowState) => windowState.id === id);
  }

  toggleModule(id: ModuleId): void {
    if (this.isOpen(id)) {
      this.raiseWindow(id);
      return;
    }
    const count = this.windows().length;
    const width = WIDTHS[id] ?? 320;
    const x = Math.min(140 + (count % 5) * 28, Math.max(this.size.width - width - 24, 16));
    const y = 72 + (count % 5) * 28;
    this.windows.update((list) => [...list, { id, x, y, width }]);
  }

  closeWindow(id: ModuleId): void {
    this.windows.update((list) => list.filter((windowState) => windowState.id !== id));
  }

  closeAllWindows(): void {
    this.windows.set([]);
    this.readerArticle.set(null);
  }

  randomCountry(): void {
    const list = [...this.countryLookup().values()].filter(
      (country) => country.cca3 !== this.country().cca3,
    );
    if (!list.length) return;
    const pick = list[Math.floor(Math.random() * list.length)];
    this.countrySelected.emit(pick.cca2);
  }

  raiseWindow(id: ModuleId): void {
    this.windows.update((list) => {
      const target = list.find((windowState) => windowState.id === id);
      if (!target) return list;
      return [...list.filter((windowState) => windowState.id !== id), target];
    });
  }

  openReader(item: NewsItem): void {
    this.readerArticle.set(item);
  }

  closeReader(): void {
    this.readerArticle.set(null);
  }

  readerPosition(): { x: number; y: number } {
    return {
      x: Math.max(this.size.width / 2 - 190, 16),
      y: Math.max(this.size.height / 2 - 160, 64),
    };
  }

  area(value: number): string {
    return formatArea(value);
  }

  flagSmall(country: Country): string {
    return `https://flagcdn.com/w20/${country.cca2.toLowerCase()}.png`;
  }

  flagLarge(): string {
    return `https://flagcdn.com/w80/${this.country().cca2.toLowerCase()}.png`;
  }

  newsTime(seen: string): string {
    return gdeltTime(seen);
  }

  date(iso: string): string {
    return shortDate(iso);
  }

  weekday(iso: string): string {
    return weekdayShort(iso);
  }

  weatherLabel(code: number): string {
    return weatherLabel(code);
  }

  rate(value: number): string {
    return significant(value);
  }

  onCompareChange(event: Event): void {
    this.compareCode.set((event.target as HTMLSelectElement).value);
  }

  reload(): void {
    const country = this.country();
    void this.series.run(() => this.bank.countrySeries(country.cca3));
    void this.summary.run(() => this.wiki.summary(country.name.common));
    void this.news.run(() => this.newsApi.countryNews(country.name.common));
    void this.holidays.run(() => this.holidaysApi.upcoming(country.cca2));
  }

  private defaultLayout(): WorkspaceWindow[] {
    const { width, height } = this.size;
    const rightX = Math.max(width - 356, 340);
    return [
      { id: 'key', x: 16, y: 16, width: 300 },
      { id: 'signals', x: rightX, y: 16, width: 340 },
      { id: 'overview', x: 16, y: Math.min(340, height - 240), width: 300 },
      { id: 'trends', x: rightX, y: Math.min(380, height - 280), width: 300 },
    ];
  }
}

function last(series: Series | undefined): Series[number] | null {
  return series?.at(-1) ?? null;
}
