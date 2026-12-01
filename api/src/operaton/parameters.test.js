import { describe, expect, it } from 'vitest';

import { buildIsolatieParams, operatonConfig } from './parameters.js';

describe('buildIsolatieParams', () => {
  it('sends the roof and every input of DMN version 23, with the spec values', () => {
    const gebouwgegevens = {
      bestaande_isolatie: { R_waarde_m2K_per_W: 2.8 },
      dak: { oppervlakte_m2: 120 },
    };

    expect(buildIsolatieParams(gebouwgegevens)).toEqual({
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
    });
  });
});

describe('operatonConfig', () => {
  it('uses the local engine with the demo login by default', () => {
    expect(operatonConfig({})).toEqual({
      baseUrl: 'http://localhost:8081/engine-rest',
      user: 'demo',
      password: 'demo',
    });
  });

  it('sends no login to another engine unless one is set', () => {
    expect(
      operatonConfig({ OPERATON_BASE_URL: 'https://operaton.open-regels.nl/engine-rest/' })
    ).toEqual({
      baseUrl: 'https://operaton.open-regels.nl/engine-rest',
      user: undefined,
      password: undefined,
    });
  });

  it('treats an empty login as none, even locally', () => {
    expect(operatonConfig({ OPERATON_USER: '', OPERATON_PASSWORD: '' })).toMatchObject({
      user: undefined,
      password: undefined,
    });
  });
});
