import { formatUnit, compactNumber, formatDelta } from './format';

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
});
