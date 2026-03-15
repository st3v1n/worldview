import {
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  inject,
  input,
  output,
  signal,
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
import {
  INDICATOR_MAP,
  IndicatorSeries,
  Series,
} from '../../core/models/indicators';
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
import { SparklineComponent } from '../../shared/sparkline/sparkline.component';
import { SectionComponent } from '../../shared/section/section.component';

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
    ids: [
      'SH.XPD.CHEX.GD.ZS',
      'SH.MED.PHYS.ZS',
      'SE.ADT.LITR.ZS',
      'SE.PRM.NENR',
      'SH.DYN.MORT',
    ],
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

@Component({
  selector: 'app-country-panel',
  imports: [SparklineComponent, SectionComponent],
  templateUrl: './country-panel.component.html',
})
export class CountryPanelComponent {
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

  readonly series = new AsyncValue<IndicatorSeries>();
  readonly summary = new AsyncValue<WikiSummary>();
  readonly news = new AsyncValue<NewsItem[]>();
  readonly fx = new AsyncValue<FxRates>();
  readonly weather = new AsyncValue<WeatherReport>();
  readonly holidays = new AsyncValue<Holiday[]>();
  readonly compareSeries = new AsyncValue<IndicatorSeries>();
  readonly compareCode = signal('');
  readonly expanded = signal(false);
  readonly now = signal(new Date());

  readonly timezone = computed(() => this.weather.value()?.now.timezone ?? 'UTC');
  readonly clock = computed(() => localTime(this.timezone(), this.now()));
  readonly day = computed(() => localDate(this.timezone(), this.now()));
  readonly offset = computed(() => utcOffset(this.timezone(), this.now()));

  readonly capital = computed(() => this.country().capital[0] ?? '--');
  readonly coords = computed(() => this.country().latlng);
  readonly currencies = computed(() =>
    Object.entries(this.country().currencies ?? {}),
  );
  readonly languages = computed(() =>
    Object.values(this.country().languages ?? {}),
  );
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
          indicator && latest
            ? formatUnit(latest.value, indicator.unit, indicator.decimals)
            : '--',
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
          indicator && latest
            ? formatUnit(latest.value, indicator.unit, indicator.decimals)
            : '--',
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
        a && b && a.value !== 0
          ? ((b.value - a.value) / Math.abs(a.value)) * 100
          : null;
      return {
        label: indicator?.short ?? id,
        a: indicator && a ? formatUnit(a.value, indicator.unit, indicator.decimals) : '--',
        b: indicator && b ? formatUnit(b.value, indicator.unit, indicator.decimals) : '--',
        delta,
        deltaLabel:
          delta === null
            ? '--'
            : `${delta > 0 ? '+' : ''}${delta.toFixed(1)}%`,
      };
    });
  });

  constructor() {
    if (this.platform.isBrowser) {
      const timer = setInterval(() => this.now.set(new Date()), 1000);
      this.destroyRef.onDestroy(() => clearInterval(timer));

      fromEvent<KeyboardEvent>(this.document, 'keydown')
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe((event) => {
          if (event.key === 'Escape') this.closed.emit();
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
}

function last(series: Series | undefined): Series[number] | null {
  return series?.at(-1) ?? null;
}
