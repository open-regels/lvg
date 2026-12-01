import { describe, expect, it } from 'vitest';

import { formatDatum, formatDatumTijd, formatEuro, formatGetal, formatRWaarde } from './format';

// Intl puts a no-break space between the euro sign and the amount.
const NBSP = ' ';

describe('format', () => {
  it('formats a whole amount in euros without decimals', () => {
    expect(formatEuro(4080)).toBe(`€${NBSP}4.080`);
  });

  it('keeps the cents of an amount that has them', () => {
    expect(formatEuro(37.5)).toBe(`€${NBSP}37,50`);
  });

  it('formats a date as day, month and year in Dutch', () => {
    expect(formatDatum('2025-01-01')).toBe('1 januari 2025');
  });

  it('formats a number with a decimal comma', () => {
    expect(formatGetal(2.8)).toBe('2,8');
    expect(formatGetal(0.035)).toBe('0,035');
  });

  it('formats a moment as its date and time in the Netherlands, summer time included', () => {
    expect(formatDatumTijd('2026-11-26T10:12:00+01:00')).toBe('26 november 2026, 10:12');
    expect(formatDatumTijd('2026-10-22T15:30:00+02:00')).toBe('22 oktober 2026, 15:30');
  });

  it('formats an R-value with one decimal, as the design writes them', () => {
    expect(formatRWaarde(8)).toBe('8,0');
    expect(formatRWaarde(2.8)).toBe('2,8');
  });
});
