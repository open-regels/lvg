import { describe, expect, it, vi } from 'vitest';

import { evaluateIsolatie } from './client.js';

// Carried over from src/services/operatonService.test.js: the call to Operaton moved from
// the browser to the API.
const BASE_URL = 'https://operaton.example/engine-rest';
const EVALUATE_URL = `${BASE_URL}/decision-definition/key/bereken_isolatie_opties/evaluate`;

const params = {
  huidige_r_waarde: 2.8,
  dak_oppervlakte_m2: 120,
  lambda_w_mk: 0.035,
  materiaal_cost_per_m3: 80,
  install_cost_per_m2_per_100mm: 25,
  subsidie_per_m2: 16.25,
  subsidie_min_rd: 3.5,
  subsidie_min_m2: 20,
  subsidie_max_m2: 200,
  graaddagen: 2900,
  kwh_per_m3_gas: 8.8,
  gasprijs_per_m3: 1.4,
  doel_r_waarde: 6,
};

const okResponse = (body) => ({ ok: true, status: 200, json: async () => body });

// A complete result for one target value, as Operaton returns it.
const RESULT = {
  extra_dikte_mm: { value: 112 },
  totale_kosten: { value: 4435 },
  subsidie: { value: 2185 },
  netto_kosten: { value: 2250 },
  besparing_jaar: { value: 640 },
  terugverdientijd: { value: 3.5 },
};

describe('evaluateIsolatie', () => {
  it('posts the inputs with their types to the decision on baseUrl', async () => {
    const fetch = vi.fn(async () => okResponse([RESULT]));

    const result = await evaluateIsolatie(params, { baseUrl: BASE_URL, fetch });

    expect(result).toEqual(RESULT);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(EVALUATE_URL);
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toEqual({
      variables: {
        huidige_r_waarde: { value: 2.8, type: 'Double' },
        dak_oppervlakte_m2: { value: 120, type: 'Double' },
        lambda_w_mk: { value: 0.035, type: 'Double' },
        materiaal_cost_per_m3: { value: 80, type: 'Integer' },
        install_cost_per_m2_per_100mm: { value: 25, type: 'Integer' },
        subsidie_per_m2: { value: 16.25, type: 'Double' },
        subsidie_min_rd: { value: 3.5, type: 'Double' },
        subsidie_min_m2: { value: 20, type: 'Integer' },
        subsidie_max_m2: { value: 200, type: 'Integer' },
        graaddagen: { value: 2900, type: 'Integer' },
        kwh_per_m3_gas: { value: 8.8, type: 'Double' },
        gasprijs_per_m3: { value: 1.4, type: 'Double' },
        doel_r_waarde: { value: 6, type: 'Double' },
      },
    });
  });

  it('accepts a result without a payback time: version 23 gives none when nothing is saved', async () => {
    const zonderBesparing = {
      ...RESULT,
      besparing_jaar: { value: 0 },
      terugverdientijd: { value: null },
    };
    const fetch = vi.fn(async () => okResponse([zonderBesparing]));

    await expect(evaluateIsolatie(params, { baseUrl: BASE_URL, fetch })).resolves.toEqual(
      zonderBesparing
    );
  });

  it('sends no Authorization header without a login', async () => {
    const fetch = vi.fn(async () => okResponse([RESULT]));

    await evaluateIsolatie(params, { baseUrl: BASE_URL, fetch });

    expect(fetch.mock.calls[0][1].headers).toEqual({ 'Content-Type': 'application/json' });
  });

  it('sends Basic authentication when a login is set', async () => {
    const fetch = vi.fn(async () => okResponse([RESULT]));

    await evaluateIsolatie(params, { baseUrl: BASE_URL, user: 'demo', password: 'demo', fetch });

    expect(fetch.mock.calls[0][1].headers).toEqual({
      'Content-Type': 'application/json',
      Authorization: `Basic ${Buffer.from('demo:demo').toString('base64')}`,
    });
  });

  it('limits each call to 10 seconds', async () => {
    const fetch = vi.fn(async () => okResponse([RESULT]));

    await evaluateIsolatie(params, { baseUrl: BASE_URL, fetch });

    expect(fetch.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  it.each([
    ['no result', []],
    ['a result without the amounts', [{ aanbeveling: { value: '' } }]],
  ])('throws when the decision gives %s', async (_, body) => {
    const fetch = vi.fn(async () => okResponse(body));

    await expect(evaluateIsolatie(params, { baseUrl: BASE_URL, fetch })).rejects.toThrow(
      'DMN evaluation gave no usable result'
    );
  });

  it('throws on a non-OK response', async () => {
    const fetch = vi.fn(async () => ({ ok: false, status: 500, text: async () => 'boom' }));

    await expect(evaluateIsolatie(params, { baseUrl: BASE_URL, fetch })).rejects.toThrow(
      'DMN evaluation failed (500)'
    );
  });
});
