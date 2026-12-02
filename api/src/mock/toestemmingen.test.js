import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { handle } from '../core/router.js';
import { resetToestemmingenForTests } from '../resources/toestemmingen.js';
import { getDak } from '../sources/registers.js';
import { historie } from './toestemmingen.js';

const opKlok = (iso) => vi.useFakeTimers({ now: new Date(iso), toFake: ['Date'] });

const overzicht = (scenario) =>
  handle({
    method: 'GET',
    path: '/api/v1/toestemmingen',
    headers: { 'X-LVG-Scenario': scenario },
  });

beforeEach(() => {
  resetToestemmingenForTests();
  vi.stubEnv('LVG_SCENARIOS', 'on');
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('the mock consent history', () => {
  it('dates the four consents back from today, with their own UTC offset', () => {
    const consents = historie('een-woning', '2026-12-01');

    expect(consents.map((c) => [c.kenmerk, c.aannemerId, c.woningId, c.gegevenOp])).toEqual([
      ['TS-2026-1129-9004', 'a-4e07', 'w-7f3a', '2026-11-29T09:12:00+01:00'],
      ['TS-2026-1126-9003', 'a-91d2', 'w-7f3a', '2026-11-26T10:12:00+01:00'],
      // 22 October is still summer time in the Netherlands.
      ['TS-2026-1022-9002', 'a-17fa', 'w-7f3a', '2026-10-22T15:30:00+02:00'],
      ['TS-2026-1106-9001', 'a-c3b8', 'w-7f3a', '2026-11-06T11:05:00+01:00'],
    ]);
    expect(consents.map((c) => [c.termijnDagen, c.gegevenssets.length])).toEqual([
      [14, 2],
      [14, 3],
      [30, 3],
      [30, 2],
    ]);
    expect(consents[1].opgehaald).toEqual(['2026-11-26T10:14:00+01:00']);
    expect(consents[2].opgehaald).toHaveLength(1);
    expect(consents[3].ingetrokkenOp).toBe('2026-11-11T08:40:00+01:00');
    expect(consents[0].opgehaald).toEqual([]);
    expect(consents[0].ingetrokkenOp).toBeUndefined();
  });

  it('puts WarmteWerken and DakTotaal on the other properties for three properties', () => {
    const consents = historie('drie-woningen', '2026-12-01');

    expect(consents.map((c) => c.woningId)).toEqual(['w-7f3a', 'w-7f3a', 'w-2c91', 'w-b04e']);
  });

  it('has consents only for properties with roof data, where they can be given', async () => {
    for (const { woningId } of historie('drie-woningen', '2026-12-01')) {
      expect(await getDak('drie-woningen', woningId), woningId).not.toBeNull();
    }
  });

  it('has nothing for a citizen without a property', () => {
    expect(historie('geen-woning', '2026-12-01')).toEqual([]);
  });

  it.each(['2026-12-01T11:00:00Z', '2026-11-19T11:00:00Z'])(
    'gives the four statuses on any day (clock at %s)',
    async (klok) => {
      opKlok(klok);

      const { toestemmingen } = (await overzicht('een-woning')).body;

      expect(toestemmingen.map((t) => [t.kenmerk.slice(-4), t.status, t.datum.label])).toEqual([
        ['9004', 'actief', 'Geldig tot'],
        ['9003', 'opgehaald', 'Geldig tot'],
        ['9001', 'ingetrokken', 'Ingetrokken op'],
        ['9002', 'verlopen', 'Verlopen op'],
      ]);
    }
  );

  it('dates the list entries as the spec table has them, on 1 December 2026', async () => {
    opKlok('2026-12-01T11:00:00Z');

    const { toestemmingen } = (await overzicht('een-woning')).body;

    expect(toestemmingen.map((t) => t.datum.waarde)).toEqual([
      '2026-12-13',
      '2026-12-10',
      '2026-11-11',
      '2026-11-21',
    ]);
  });
});
