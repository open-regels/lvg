import { describe, expect, it } from 'vitest';

import { ProblemError } from '../core/http.js';
import { feedbackOmgeving } from './feedbackOmgeving.js';

const metOmgeving = (LVG_OMGEVING) => ({ env: { LVG_OMGEVING } });

describe('feedbackOmgeving', () => {
  it.each(['acc', 'lokaal'])('returns %s', (omgeving) => {
    expect(feedbackOmgeving(metOmgeving(omgeving))).toBe(omgeving);
  });

  it.each(['stable', undefined, '', 'productie'])('answers 404 for %j', (omgeving) => {
    let fout;
    try {
      feedbackOmgeving(metOmgeving(omgeving));
    } catch (error) {
      fout = error;
    }
    expect(fout).toBeInstanceOf(ProblemError);
    expect(fout.status).toBe(404);
    expect(fout.title).toBe('Niet gevonden');
    expect(fout.detail).toBe('Deze pagina bestaat niet (meer).');
    expect(fout.burgerActie).toBe('Ga naar de pagina Wonen in MijnOverheid.');
  });
});
