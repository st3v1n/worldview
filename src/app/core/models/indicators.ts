export type Unit =
  | 'usd'
  | 'usd-short'
  | 'percent'
  | 'years'
  | 'per-1000'
  | 'index'
  | 'count';

export type Category =
  | 'economy'
  | 'people'
  | 'health'
  | 'environment'
  | 'tech';

export interface Indicator {
  id: string;
  label: string;
  short: string;
  unit: Unit;
  category: Category;
  decimals?: number;
}

export type Series = { year: number; value: number }[];

export type IndicatorSeries = Record<string, Series>;

export const INDICATORS: Indicator[] = [
  {
    id: 'NY.GDP.MKTP.CD',
    label: 'GDP (current US$)',
    short: 'GDP',
    unit: 'usd',
    category: 'economy',
  },
  {
    id: 'NY.GDP.PCAP.CD',
    label: 'GDP per capita',
    short: 'GDP / capita',
    unit: 'usd',
    category: 'economy',
  },
  {
    id: 'NY.GDP.MKTP.KD.ZG',
    label: 'GDP growth',
    short: 'GDP growth',
    unit: 'percent',
    category: 'economy',
    decimals: 1,
  },
  {
    id: 'FP.CPI.TOTL.ZG',
    label: 'Inflation (CPI)',
    short: 'Inflation',
    unit: 'percent',
    category: 'economy',
    decimals: 1,
  },
  {
    id: 'SL.UEM.TOTL.ZS',
    label: 'Unemployment',
    short: 'Unemployment',
    unit: 'percent',
    category: 'economy',
    decimals: 1,
  },
  {
    id: 'NE.EXP.GNFS.ZS',
    label: 'Exports (% of GDP)',
    short: 'Exports',
    unit: 'percent',
    category: 'economy',
    decimals: 1,
  },
  {
    id: 'NE.IMP.GNFS.ZS',
    label: 'Imports (% of GDP)',
    short: 'Imports',
    unit: 'percent',
    category: 'economy',
    decimals: 1,
  },
  {
    id: 'BX.KLT.DINV.CD.WD',
    label: 'Foreign direct investment',
    short: 'FDI',
    unit: 'usd',
    category: 'economy',
  },
  {
    id: 'SP.POP.TOTL',
    label: 'Population',
    short: 'Population',
    unit: 'count',
    category: 'people',
  },
  {
    id: 'EN.POP.DNST',
    label: 'Population density',
    short: 'Density',
    unit: 'index',
    category: 'people',
    decimals: 1,
  },
  {
    id: 'SP.URB.TOTL.IN.ZS',
    label: 'Urban population',
    short: 'Urban',
    unit: 'percent',
    category: 'people',
    decimals: 1,
  },
  {
    id: 'SP.POP.0014.TO.ZS',
    label: 'Population 0-14',
    short: 'Age 0-14',
    unit: 'percent',
    category: 'people',
    decimals: 1,
  },
  {
    id: 'SP.POP.65UP.TO.ZS',
    label: 'Population 65+',
    short: 'Age 65+',
    unit: 'percent',
    category: 'people',
    decimals: 1,
  },
  {
    id: 'SP.DYN.TFRT.IN',
    label: 'Fertility rate',
    short: 'Fertility',
    unit: 'index',
    category: 'people',
    decimals: 2,
  },
  {
    id: 'SP.DYN.LE00.IN',
    label: 'Life expectancy',
    short: 'Life expectancy',
    unit: 'years',
    category: 'health',
    decimals: 1,
  },
  {
    id: 'SH.DYN.MORT',
    label: 'Under-5 mortality',
    short: 'Child mortality',
    unit: 'per-1000',
    category: 'health',
    decimals: 1,
  },
  {
    id: 'SH.XPD.CHEX.GD.ZS',
    label: 'Health expenditure',
    short: 'Health spend',
    unit: 'percent',
    category: 'health',
    decimals: 1,
  },
  {
    id: 'SH.MED.PHYS.ZS',
    label: 'Physicians per 1,000',
    short: 'Physicians',
    unit: 'index',
    category: 'health',
    decimals: 1,
  },
  {
    id: 'SE.ADT.LITR.ZS',
    label: 'Literacy rate',
    short: 'Literacy',
    unit: 'percent',
    category: 'health',
    decimals: 1,
  },
  {
    id: 'SE.PRM.NENR',
    label: 'Primary school enrollment',
    short: 'School enrollment',
    unit: 'percent',
    category: 'health',
    decimals: 1,
  },
  {
    id: 'EN.ATM.CO2E.PC',
    label: 'CO2 emissions per capita',
    short: 'CO2 / capita',
    unit: 'index',
    category: 'environment',
    decimals: 2,
  },
  {
    id: 'AG.LND.FRST.ZS',
    label: 'Forest area',
    short: 'Forest',
    unit: 'percent',
    category: 'environment',
    decimals: 1,
  },
  {
    id: 'EG.FEC.RNEW.ZS',
    label: 'Renewable energy use',
    short: 'Renewables',
    unit: 'percent',
    category: 'environment',
    decimals: 1,
  },
  {
    id: 'EG.ELC.RNEW.ZS',
    label: 'Renewable electricity',
    short: 'Renewable power',
    unit: 'percent',
    category: 'environment',
    decimals: 1,
  },
  {
    id: 'IT.NET.USER.ZS',
    label: 'Internet users',
    short: 'Internet',
    unit: 'percent',
    category: 'tech',
    decimals: 1,
  },
  {
    id: 'IT.CEL.SETS.P2',
    label: 'Mobile subscriptions',
    short: 'Mobile',
    unit: 'index',
    category: 'tech',
    decimals: 1,
  },
];

export const INDICATOR_MAP = new Map(INDICATORS.map((i) => [i.id, i]));

export interface MapMetric {
  id: string;
  label: string;
  indicator: string;
  minimum?: number;
}

export const MAP_METRICS: MapMetric[] = [
  { id: 'population', label: 'Population', indicator: 'SP.POP.TOTL' },
  {
    id: 'gdp-capita',
    label: 'GDP per capita',
    indicator: 'NY.GDP.PCAP.CD',
  },
  { id: 'growth', label: 'GDP growth', indicator: 'NY.GDP.MKTP.KD.ZG' },
  { id: 'inflation', label: 'Inflation', indicator: 'FP.CPI.TOTL.ZG' },
  { id: 'life', label: 'Life expectancy', indicator: 'SP.DYN.LE00.IN' },
  {
    id: 'unemployment',
    label: 'Unemployment',
    indicator: 'SL.UEM.TOTL.ZS',
  },
  { id: 'co2', label: 'CO2 per capita', indicator: 'EN.ATM.CO2E.PC' },
  { id: 'internet', label: 'Internet users', indicator: 'IT.NET.USER.ZS' },
];
