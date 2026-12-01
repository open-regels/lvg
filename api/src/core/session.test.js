import { describe, expect, it } from 'vitest';

import { GEDEELD, resolveSessie } from './session.js';

const ID = '3f2b8c1e-5d4a-4b7e-9c2f-0a1b2c3d4e5f';

describe('resolveSessie', () => {
  it('uses the X-LVG-Sessie id, in lower case and read case-insensitively', () => {
    expect(resolveSessie({ 'X-LVG-Sessie': ID })).toBe(ID);
    expect(resolveSessie({ 'x-lvg-sessie': ID.toUpperCase() })).toBe(ID);
  });

  it('falls back to the shared sandbox without a UUID', () => {
    expect(GEDEELD).toBe('gedeeld');
    expect(resolveSessie({})).toBe(GEDEELD);
    expect(resolveSessie({ 'X-LVG-Sessie': '' })).toBe(GEDEELD);
    expect(resolveSessie({ 'X-LVG-Sessie': 'mijn-sessie' })).toBe(GEDEELD);
    expect(resolveSessie({ 'X-LVG-Sessie': `${ID}0` })).toBe(GEDEELD);
  });
});
