import {
  compactNumber,
  formatDelta,
  formatUnit,
  gdeltTime,
  median,
  normalizeTitle,
  pctChange,
  quantile,
} from './format';

describe('format', () => {
  it('formats usd with compact notation', () => {
    expect(formatUnit(1_400_000_000_000, 'usd')).toBe('$1.4T');
  });

  it('formats percentages with decimals', () => {
    expect(formatUnit(6.84, 'percent', 1)).toBe('6.8%');
  });

  it('formats counts compactly', () => {
    expect(compactNumber(1_428_600_000)).toBe('1.43B');
  });

  it('formats deltas with sign', () => {
    expect(formatDelta(3.2)).toBe('+3.2%');
    expect(formatDelta(-1.5)).toBe('-1.5%');
    expect(formatDelta(null)).toBe('--');
  });

  it('computes the median for odd, even and empty input', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNull();
  });

  it('interpolates quantiles on sorted input', () => {
    expect(quantile([1, 2, 3, 4], 0)).toBe(1);
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(quantile([1, 2, 3, 4], 1)).toBe(4);
    expect(quantile([], 0.5)).toBe(0);
  });

  it('computes percent change and guards against a zero base', () => {
    expect(pctChange(110, 100)).toBe(10);
    expect(pctChange(5, 0)).toBeNull();
  });

  it('parses GDELT timestamps and passes unparseable input through', () => {
    expect(gdeltTime('20240115T093000Z')).toContain('JAN 15');
    expect(gdeltTime('not-a-timestamp')).toBe('not-a-timestamp');
  });

  it('strips parentheticals from titles', () => {
    expect(normalizeTitle('France (French Republic)')).toBe('France');
  });
});
