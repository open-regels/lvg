import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { expectValidResponse } from '../../test/contract.js';
import { withoutRoofData } from '../../test/roofData.js';
import { handle } from '../core/router.js';
import { csvVeld, resetToestemmingenForTests } from './toestemmingen.js';

const VERPLICHT = ['woning-en-dak', 'huidige-isolatie'];

const geef = (body, woningId = 'w-7f3a', headers = {}) =>
  handle({
    method: 'POST',
    path: `/api/v1/woningen/${woningId}/toestemmingen`,
    headers: { 'Content-Type': 'application/json', ...headers },
    body,
  });

const bekijk = (kenmerk, headers = {}) =>
  handle({ method: 'GET', path: `/api/v1/toestemmingen/${kenmerk}`, headers });

const aanvraag = (extra = {}) => ({
  aannemerId: 'a-91d2',
  gegevenssets: [...VERPLICHT, 'energiegegevens'],
  termijnDagen: 14,
  ...extra,
});

beforeEach(() => {
  resetToestemmingenForTests();
  vi.useFakeTimers({ now: new Date('2026-11-19T12:00:00Z'), toFake: ['Date'] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe('POST /woningen/{id}/toestemmingen', () => {
  it.each([
    ['the text null', 'null'],
    ['the value null', null],
    ['a JSON array', '[]'],
    ['a JSON string', '"aanvraag"'],
  ])('answers 400 for %s as body', async (_, body) => {
    const response = await geef(body);

    expect(response.status).toBe(400);
    expect(response.body.title).toBe('Aanvraag niet leesbaar');
    expectValidResponse('createToestemming', response);
  });

  it('creates a consent with a kenmerk, validity and Location', async () => {
    const response = await geef(aanvraag());

    expect(response.status).toBe(201);
    expectValidResponse('createToestemming', response);
    expect(response.body.kenmerk).toBe('TS-2026-1119-0001');
    expect(response.headers.Location).toBe('/api/v1/toestemmingen/TS-2026-1119-0001');
    expect(response.body).toMatchObject({
      gedeeldMet: 'IsolatieGroep Rotterdam',
      doel: 'Offerte voor dakisolatie maken',
      gegevenssets: ['Woning en dak', 'Huidige isolatie', 'Energiegegevens'],
      geldigTot: '2026-12-03',
      termijnDagen: 14,
      woning: { id: 'w-7f3a', adresKort: 'Voorbeeldlaan 73 B' },
    });
    // From 1.6.0 an active consent can be withdrawn.
    expect(response.body.acties.map((a) => a.type)).toEqual([
      'terug-naar-woning',
      'beheer-gegevens',
      'trek-in',
    ]);
    expect(response.body.status).toBe('actief');
  });

  it('numbers consents per day', async () => {
    await geef(aanvraag());
    const tweede = await geef(aanvraag({ termijnDagen: 7 }));

    expect(tweede.body.kenmerk).toBe('TS-2026-1119-0002');
    expect(tweede.body.geldigTot).toBe('2026-11-26');
  });

  it('accepts a body that arrives as JSON text', async () => {
    const response = await geef(JSON.stringify(aanvraag()));
    expect(response.status).toBe(201);
  });

  it.each([
    ['no contractor', { aannemerId: undefined }],
    ['an unknown contractor', { aannemerId: 'a-0000' }],
  ])('rejects %s with "Kies een aannemer."', async (_, extra) => {
    const response = await geef(aanvraag(extra));

    expect(response.status).toBe(400);
    expectValidResponse('createToestemming', response);
    expect(response.body.burgerActie).toBe('Kies een aannemer.');
  });

  it('rejects switching off a required data set', async () => {
    const response = await geef(aanvraag({ gegevenssets: ['woning-en-dak', 'energiegegevens'] }));

    expect(response.status).toBe(400);
    expectValidResponse('createToestemming', response);
    expect(response.body.burgerActie).toEqual(expect.any(String));
  });

  it.each([
    ['an unknown data set', { gegevenssets: [...VERPLICHT, 'bsn'] }],
    ['a duration that is not offered', { termijnDagen: 365 }],
    ['a body that is not JSON', 'geen json'],
  ])('rejects %s', async (_, extra) => {
    const body = typeof extra === 'string' ? extra : aanvraag(extra);
    const response = await geef(body);

    expect(response.status).toBe(400);
    expectValidResponse('createToestemming', response);
  });

  it('answers 404 for a property without roof insulation advice', async () => {
    withoutRoofData('w-7f3a');
    const response = await geef(aanvraag());

    expect(response.status).toBe(404);
    expect(response.body.title).toBe('Geen advies voor deze woning');
    expectValidResponse('createToestemming', response);
  });
});

describe('GET /toestemmingen/{kenmerk}', () => {
  it('returns a consent that was given', async () => {
    const { body } = await geef(aanvraag());

    const response = await bekijk(body.kenmerk);

    expect(response.status).toBe(200);
    expectValidResponse('getToestemming', response);
    expect(response.body).toEqual(body);
  });

  it('answers 404 for an unknown kenmerk', async () => {
    const response = await bekijk('TS-2026-1119-9999');

    expect(response.status).toBe(404);
    expectValidResponse('getToestemming', response);
  });

  it('keeps consents of today and the previous day only', async () => {
    vi.setSystemTime(new Date('2026-11-17T12:00:00Z'));
    const eergisteren = (await geef(aanvraag())).body.kenmerk;
    vi.setSystemTime(new Date('2026-11-18T12:00:00Z'));
    const gisteren = (await geef(aanvraag())).body.kenmerk;
    vi.setSystemTime(new Date('2026-11-19T12:00:00Z'));

    expect((await bekijk(gisteren)).status).toBe(200);
    const response = await bekijk(eergisteren);
    expect(response.status).toBe(404);
    expectValidResponse('getToestemming', response);
  });

  it('does not show one simulated citizen the consent of another', async () => {
    vi.stubEnv('LVG_SCENARIOS', 'on');
    const { body } = await geef(aanvraag(), 'w-7f3a', { 'X-LVG-Scenario': 'een-woning' });

    const response = await bekijk(body.kenmerk, { 'X-LVG-Scenario': 'geen-woning' });

    expect(response.status).toBe(404);
  });
});

describe('Part 4: the overview, the detail and withdrawing (API 1.6.0)', () => {
  const met = (scenario) => ({ 'X-LVG-Scenario': scenario });
  const lijst = (headers = {}) =>
    handle({
      method: 'GET',
      path: '/api/v1/toestemmingen',
      headers: { ...met('een-woning'), ...headers },
    });
  const trekIn = (kenmerk, scenario = 'een-woning') =>
    handle({
      method: 'POST',
      path: `/api/v1/toestemmingen/${kenmerk}/intrekking`,
      headers: met(scenario),
    });

  beforeEach(() => {
    vi.stubEnv('LVG_SCENARIOS', 'on');
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
  });

  describe('GET /toestemmingen', () => {
    it('lists the consents newest first, with a download action', async () => {
      const response = await lijst();

      expect(response.status).toBe(200);
      expectValidResponse('listToestemmingen', response);
      const [eerste] = response.body.toestemmingen;
      expect(eerste).toEqual({
        kenmerk: 'TS-2026-1129-9004',
        woning: expect.objectContaining({ id: 'w-7f3a', adresKort: 'Voorbeeldlaan 73 B' }),
        gedeeldMet: 'EcoTherm Isolatie',
        doel: 'Offerte voor dakisolatie maken',
        aantalGegevenssets: 2,
        status: 'actief',
        statusTekst: 'Actief · nog niet opgehaald',
        datum: { label: 'Geldig tot', waarde: '2026-12-13' },
      });
      expect(response.body.toestemmingen.map((t) => t.statusTekst)).toEqual([
        'Actief · nog niet opgehaald',
        'Opgehaald · nog geldig',
        'Ingetrokken',
        'Verlopen',
      ]);
      expect(response.body.acties).toEqual([
        {
          type: 'download-overzicht',
          href: '/api/v1/toestemmingen',
          tekst: 'Download overzicht (CSV)',
        },
      ]);
    });

    it('puts a consent given in this instance first, as active', async () => {
      const gegeven = await geef(aanvraag(), 'w-7f3a', met('een-woning'));

      const [eerste] = (await lijst()).body.toestemmingen;

      expect(eerste.kenmerk).toBe(gegeven.body.kenmerk);
      expect(eerste.status).toBe('actief');
    });

    it("never shows another scenario's consents, and offers no download without any", async () => {
      await geef(aanvraag(), 'w-7f3a', met('een-woning'));

      const leeg = await lijst(met('geen-woning'));

      expectValidResponse('listToestemmingen', leeg);
      expect(leeg.body).toEqual({ toestemmingen: [], acties: [] });
    });

    it('gives the overview as CSV for Accept: text/csv', async () => {
      const response = await lijst({ Accept: 'text/csv' });

      expect(response.status).toBe(200);
      expectValidResponse('listToestemmingen', response);
      expect(response.headers['Content-Type']).toBe('text/csv; charset=utf-8');
      expect(response.headers['Content-Disposition']).toBe(
        'attachment; filename="toestemmingen.csv"'
      );
      expect(response.body.startsWith('﻿')).toBe(true);
      const regels = response.body.slice(1).trimEnd().split('\r\n');
      expect(regels[0]).toBe(
        'Kenmerk;Bedrijf;Doel;Woning;Status;Gegeven op;Geldig tot;Ingetrokken op'
      );
      expect(regels).toHaveLength(5);
      expect(regels[1]).toBe(
        'TS-2026-1129-9004;EcoTherm Isolatie;Offerte voor dakisolatie maken;Voorbeeldlaan 73 B, 3000 SS Rotterdam;Actief · nog niet opgehaald;2026-11-29;2026-12-13;'
      );
      expect(regels[3]).toMatch(
        /^TS-2026-1106-9001;DakTotaal B\.V\.;.*;Ingetrokken;2026-11-06;2026-12-06;2026-11-11$/
      );
    });

    it('quotes a CSV field that holds the separator or a quote', () => {
      expect(csvVeld('A;B')).toBe('"A;B"');
      expect(csvVeld('Zeg "ja"')).toBe('"Zeg ""ja"""');
      expect(csvVeld('Gewoon')).toBe('Gewoon');
    });

    it('answers 406 for a representation it does not offer', async () => {
      const response = await lijst({ Accept: 'application/xml' });

      expect(response.status).toBe(406);
      expectValidResponse('listToestemmingen', response);
    });
  });

  describe('GET /toestemmingen/{kenmerk}', () => {
    it('gives the log newest first, the date of its status and what the company fetched', async () => {
      const response = await bekijk('TS-2026-1126-9003', met('een-woning'));

      expect(response.status).toBe(200);
      expectValidResponse('getToestemming', response);
      const t = response.body;
      expect(t.status).toBe('opgehaald');
      expect(t.datum).toEqual({ label: 'Geldig tot', waarde: '2026-12-10' });
      expect(t.gegevenOp).toBe('2026-11-26T10:12:00+01:00');
      expect(t.logboek).toEqual([
        {
          moment: '2026-11-26T10:14:00+01:00',
          tekst: 'Gegevens opgehaald door IsolatieGroep Rotterdam',
        },
        { moment: '2026-11-26T10:12:00+01:00', tekst: 'Toestemming gegeven' },
      ]);
      expect(t.opgehaaldeGegevens).toEqual({
        opgehaaldOp: '2026-11-26T10:14:00+01:00',
        uitleg:
          'Op 26 november 2026 heeft IsolatieGroep Rotterdam al gegevens opgehaald. Die gegevens staan nu bij het bedrijf. Wilt u dat het bedrijf ze verwijdert? Dat vraagt u zelf aan het bedrijf. Dat is uw recht volgens de privacywet (AVG).',
        contact: {
          naam: 'Privacyfunctionaris',
          email: 'privacy@isolatiegroep-rotterdam.example',
        },
      });
      expect(t.acties.map((a) => a.type)).toEqual([
        'terug-naar-woning',
        'beheer-gegevens',
        'trek-in',
      ]);
      expect(t.acties.find((a) => a.type === 'beheer-gegevens').href).toBe('/api/v1/toestemmingen');
      expect(t.acties.find((a) => a.type === 'trek-in')).toEqual({
        type: 'trek-in',
        href: '/api/v1/toestemmingen/TS-2026-1126-9003/intrekking',
        tekst: 'Trek toestemming in',
      });
    });

    it.each([
      ['TS-2026-1129-9004', 'actief', true, false],
      ['TS-2026-1022-9002', 'verlopen', false, true],
      ['TS-2026-1106-9001', 'ingetrokken', false, false],
    ])(
      '%s (%s): offers trek-in %s, shows fetched data %s',
      async (kenmerk, status, trekInAangeboden, opgehaald) => {
        const response = await bekijk(kenmerk, met('een-woning'));

        expectValidResponse('getToestemming', response);
        expect(response.body.status).toBe(status);
        expect(response.body.acties.some((a) => a.type === 'trek-in')).toBe(trekInAangeboden);
        expect('opgehaaldeGegevens' in response.body).toBe(opgehaald);
      }
    );

    it('logs the expiry and the withdrawal of the history consents', async () => {
      const verlopen = (await bekijk('TS-2026-1022-9002', met('een-woning'))).body;
      const ingetrokken = (await bekijk('TS-2026-1106-9001', met('een-woning'))).body;

      expect(verlopen.logboek[0]).toEqual({
        moment: '2026-11-21T23:59:00+01:00',
        tekst: 'Toestemming verlopen',
      });
      expect(verlopen.datum).toEqual({ label: 'Verlopen op', waarde: '2026-11-21' });
      expect(ingetrokken.logboek[0]).toEqual({
        moment: '2026-11-11T08:40:00+01:00',
        tekst: 'Toestemming ingetrokken',
      });
      expect(ingetrokken.ingetrokkenOp).toBe('2026-11-11T08:40:00+01:00');
    });
  });

  describe('POST /toestemmingen/{kenmerk}/intrekking', () => {
    it('withdraws a consent: its status, the moment, a first log line and no trek-in', async () => {
      const response = await trekIn('TS-2026-1126-9003');

      expect(response.status).toBe(201);
      expectValidResponse('createIntrekking', response);
      expect(response.headers.Location).toBe('/api/v1/toestemmingen/TS-2026-1126-9003');
      expect(response.body.status).toBe('ingetrokken');
      expect(response.body.ingetrokkenOp).toBe('2026-12-01T13:00:00+01:00');
      expect(response.body.datum).toEqual({ label: 'Ingetrokken op', waarde: '2026-12-01' });
      expect(response.body.logboek[0]).toEqual({
        moment: '2026-12-01T13:00:00+01:00',
        tekst: 'Toestemming ingetrokken',
      });
      expect(response.body.acties.some((a) => a.type === 'trek-in')).toBe(false);
    });

    it('keeps the withdrawal for later requests in the same scenario only', async () => {
      await trekIn('TS-2026-1126-9003');

      expect((await bekijk('TS-2026-1126-9003', met('een-woning'))).body.status).toBe(
        'ingetrokken'
      );
      expect((await bekijk('TS-2026-1126-9003', met('drie-woningen'))).body.status).toBe(
        'opgehaald'
      );
    });

    it('withdraws a consent given in this instance', async () => {
      const { kenmerk } = (await geef(aanvraag(), 'w-7f3a', met('een-woning'))).body;

      const response = await trekIn(kenmerk);

      expect(response.status).toBe(201);
      expect((await lijst()).body.toestemmingen[0].status).toBe('ingetrokken');
    });

    it.each([
      ['a second time', 'TS-2026-1126-9003', true],
      ['an expired consent', 'TS-2026-1022-9002', false],
    ])('answers 409 for %s', async (_, kenmerk, eerstIntrekken) => {
      if (eerstIntrekken) await trekIn(kenmerk);

      const response = await trekIn(kenmerk);

      expect(response.status).toBe(409);
      expectValidResponse('createIntrekking', response);
      expect(response.body.burgerActie).toBe(
        'Deze toestemming is al ingetrokken of verlopen. Bekijk het overzicht.'
      );
    });

    it.each([
      ['an unknown kenmerk', 'TS-2026-1201-0042', 'een-woning'],
      ["another scenario's consent", 'TS-2026-1126-9003', 'geen-woning'],
    ])('answers 404 for %s', async (_, kenmerk, scenario) => {
      const response = await trekIn(kenmerk, scenario);

      expect(response.status).toBe(404);
      expectValidResponse('createIntrekking', response);
    });
  });
});

describe('Task 30a: a sandbox per browser tab (API 1.7.0)', () => {
  const A = '3f2b8c1e-5d4a-4b7e-9c2f-0a1b2c3d4e5f';
  const B = '7c9d0e1f-2a3b-4c5d-8e6f-1a2b3c4d5e6f';
  const kop = (sessie) => ({
    'X-LVG-Scenario': 'een-woning',
    ...(sessie ? { 'X-LVG-Sessie': sessie } : {}),
  });
  const lijst = (sessie, extra = {}) =>
    handle({ method: 'GET', path: '/api/v1/toestemmingen', headers: { ...kop(sessie), ...extra } });
  const kenmerken = async (sessie) =>
    (await lijst(sessie)).body.toestemmingen.map((t) => t.kenmerk);
  const trekIn = (kenmerk, sessie) =>
    handle({
      method: 'POST',
      path: `/api/v1/toestemmingen/${kenmerk}/intrekking`,
      headers: kop(sessie),
    });

  beforeEach(() => {
    vi.stubEnv('LVG_SCENARIOS', 'on');
    vi.setSystemTime(new Date('2026-12-01T12:00:00Z'));
  });

  it('shows a consent only to the session that gave it', async () => {
    const gegeven = await geef(aanvraag(), 'w-7f3a', kop(A));
    const { kenmerk } = gegeven.body;

    expect(await kenmerken(A)).toContain(kenmerk);
    expect(await kenmerken(B)).not.toContain(kenmerk);
    expect(await kenmerken(undefined)).not.toContain(kenmerk);
    expect((await bekijk(kenmerk, kop(A))).status).toBe(200);
    const elders = await bekijk(kenmerk, kop(B));
    expect(elders.status).toBe(404);
    expectValidResponse('getToestemming', elders);
    const csv = await lijst(B, { Accept: 'text/csv' });
    expect(csv.body).not.toContain(kenmerk);
  });

  it('keeps a withdrawal of a history consent to the session that made it', async () => {
    expect((await trekIn('TS-2026-1126-9003', A)).status).toBe(201);

    const status = async (sessie) =>
      (await lijst(sessie)).body.toestemmingen.find((t) => t.kenmerk === 'TS-2026-1126-9003')
        .status;
    expect(await status(A)).toBe('ingetrokken');
    expect(await status(B)).toBe('opgehaald');
    expect(await status(undefined)).toBe('opgehaald');
    expect((await trekIn('TS-2026-1126-9003', B)).status).toBe(201);
  });

  it('withdraws a consent of its own session only', async () => {
    const { kenmerk } = (await geef(aanvraag(), 'w-7f3a', kop(A))).body;

    const elders = await trekIn(kenmerk, B);

    expect(elders.status).toBe(404);
    expectValidResponse('createIntrekking', elders);
    expect((await bekijk(kenmerk, kop(A))).body.status).toBe('actief');
  });

  it('shares one sandbox between requests without a valid session id', async () => {
    const { kenmerk } = (await geef(aanvraag(), 'w-7f3a', kop(undefined))).body;

    expect(await kenmerken(undefined)).toContain(kenmerk);
    expect(await kenmerken('geen-uuid')).toContain(kenmerk);
    expect(await kenmerken(A)).not.toContain(kenmerk);
  });

  it('keeps at most 1,000 given consents, dropping the oldest', async () => {
    const eerste = (await geef(aanvraag(), 'w-7f3a', kop(A))).body.kenmerk;
    for (let i = 0; i < 999; i += 1) await geef(aanvraag(), 'w-7f3a', kop(B));
    expect(await kenmerken(A)).toContain(eerste);

    await geef(aanvraag(), 'w-7f3a', kop(B));

    expect(await kenmerken(A)).not.toContain(eerste);
    expect((await kenmerken(B)).length).toBe(4 + 1000);
  });
});
