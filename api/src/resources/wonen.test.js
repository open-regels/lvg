import { describe, expect, it } from 'vitest';

import { expectValidResponse } from '../../test/contract.js';
import { handle } from '../core/router.js';
import { WONEN_KAARTEN } from '../mock/teksten.js';

describe('GET /wonen', () => {
  it('ends with the card for the consents, leading to Beheer gegevens (1.6.0)', async () => {
    const response = await handle({ method: 'GET', path: '/api/v1/wonen', headers: {} });

    expectValidResponse('getWonen', response);
    expect(response.body.kaarten.at(-1)).toEqual({
      id: 'toestemmingen',
      titel: 'Uw toestemmingen',
      bron: 'LVG',
      tekst:
        'Bekijk aan welke bedrijven u toestemming hebt gegeven om gegevens over uw woning op te halen. U kunt een toestemming hier ook intrekken.',
      actie: { type: 'beheer-gegevens', href: '/api/v1/toestemmingen', tekst: 'Beheer gegevens' },
    });
  });

  it('returns the four landing cards with their actions', async () => {
    const response = await handle({ method: 'GET', path: '/api/v1/wonen', headers: {} });

    expect(response.status).toBe(200);
    expectValidResponse('getWonen', response);
    expect(response.body.kaarten.map((k) => k.titel)).toEqual([
      'Berichten over uw Buurt',
      'Ik ben woningeigenaar',
      'Ik ben huurder',
      'Uw toestemmingen',
    ]);
    const [buurt, eigenaar, huurder] = response.body.kaarten;
    expect(buurt).toMatchObject({
      bron: 'Officiële Bekendmakingen',
      tekst:
        'U vindt hier berichten over vergunningen in uw buurt, zoals evenementen en bouwplannen. Ook vindt u de bekendmakingen van nieuwe regelgeving.',
      actie: { type: 'berichten-over-uw-buurt', tekst: 'Berichten over uw Buurt' },
    });
    expect(eigenaar).toMatchObject({
      bron: 'LVG',
      tekst: WONEN_KAARTEN.woningeigenaar,
      actie: {
        type: 'bekijk-koopwoningen',
        href: '/api/v1/woningen',
        tekst: 'Bekijk koopwoningen',
      },
    });
    expect(huurder).toMatchObject({
      bron: 'LVG',
      tekst: WONEN_KAARTEN.huurder,
      actie: { type: 'bekijk-huurwoningen', tekst: 'Bekijk huurwoningen' },
    });
  });
});
