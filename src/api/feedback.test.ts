import { afterEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from './client';
import { FEEDBACK_UITDAGING_URL, stuurFeedback, type FeedbackMelding } from './feedback';

const antwoord = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const MELDING: FeedbackMelding = {
  beschrijving: 'De knop doet niets.',
  context: {
    pagina: '/wonen',
    scenario: 'een-woning',
    build: 'acc 2026.12.0',
    site: 'acc.lvg.open-regels.nl',
    browser: 'Firefox',
  },
  altcha: 'payload',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('stuurFeedback', () => {
  it('posts the report as JSON and returns the issue number', async () => {
    const fetch = vi.fn(() => Promise.resolve(antwoord(201, { nummer: 12 })));
    vi.stubGlobal('fetch', fetch);

    await expect(stuurFeedback(MELDING)).resolves.toEqual({ nummer: 12 });

    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('/api/v1/feedback');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body as string)).toEqual(MELDING);
  });

  it('throws an ApiError with the burgerActie of the API on a 503', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          antwoord(503, {
            type: 'about:blank',
            title: 'Niet beschikbaar',
            status: 503,
            instance: '/feedback',
            burgerActie: 'Probeer het over een uur opnieuw.',
          })
        )
      )
    );

    const fout = await stuurFeedback(MELDING).catch((e: unknown) => e);
    expect(fout).toBeInstanceOf(ApiError);
    expect((fout as ApiError).status).toBe(503);
    expect((fout as ApiError).burgerActie).toBe('Probeer het over een uur opnieuw.');
  });

  it('exports the challenge URL', () => {
    expect(FEEDBACK_UITDAGING_URL).toBe('/api/v1/feedback/uitdaging');
  });
});
