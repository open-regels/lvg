import { afterEach, describe, expect, it, vi } from 'vitest';

import { getBuildInfo } from './buildInfo';

// getBuildInfo reads import.meta.env on every call rather than capturing it at
// module scope, which is what lets vi.stubEnv reach it. A module-scope capture
// would be evaluated once at import and the fallback below could not be tested
// at all without vi.resetModules gymnastics.
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

// The release number is injected by vite.config.js as __APP_VERSION__. Stubbing the global
// keeps these cases independent of whatever package.json says today.
const VERSION = '2026.11.0';

const SHA = '570fd98a1c4e2b7d3f8a9016c5d4e2b7a3f81c40';

describe('getBuildInfo', () => {
  it('labels a build that carries both a SHA and a run number', () => {
    vi.stubGlobal('__APP_VERSION__', VERSION);
    vi.stubEnv('VITE_BUILD_SHA', SHA);
    vi.stubEnv('VITE_BUILD_RUN', '412');

    const info = getBuildInfo();

    expect(info.isTracked).toBe(true);
    expect(info.label).toBe('v2026.11.0 · build 570fd98 · #412');
    expect(info.version).toBe(VERSION);
  });

  it('keeps the full SHA alongside the short one, for copying', () => {
    vi.stubGlobal('__APP_VERSION__', VERSION);
    vi.stubEnv('VITE_BUILD_SHA', SHA);
    vi.stubEnv('VITE_BUILD_RUN', '412');

    const info = getBuildInfo();

    expect(info.sha).toBe(SHA);
    expect(info.shortSha).toBe('570fd98');
    expect(info.run).toBe('412');
  });

  it('falls back to "local build" when nothing was injected', () => {
    vi.stubGlobal('__APP_VERSION__', '');
    vi.stubEnv('VITE_BUILD_SHA', undefined);
    vi.stubEnv('VITE_BUILD_RUN', undefined);

    const info = getBuildInfo();

    expect(info.isTracked).toBe(false);
    expect(info.label).toBe('local build');
    expect(info.sha).toBe('');
  });

  // Half-configured counts as untracked. A run number with no commit behind it
  // implies a provenance the bundle does not have, so it must not render as
  // one — and a SHA with no run number cannot distinguish two builds of the
  // same commit, which is the whole point of the run number.
  it('treats a run number without a SHA as untracked', () => {
    vi.stubGlobal('__APP_VERSION__', '');
    vi.stubEnv('VITE_BUILD_SHA', undefined);
    vi.stubEnv('VITE_BUILD_RUN', '412');

    expect(getBuildInfo().label).toBe('local build');
  });

  it('treats a SHA without a run number as untracked', () => {
    vi.stubGlobal('__APP_VERSION__', '');
    vi.stubEnv('VITE_BUILD_SHA', SHA);
    vi.stubEnv('VITE_BUILD_RUN', undefined);

    expect(getBuildInfo().label).toBe('local build');
  });

  // Vite substitutes a missing variable with an empty string in some build
  // configurations rather than leaving it undefined, so blank must be treated
  // exactly like absent — otherwise the panel renders "build  · #".
  it('treats blank and whitespace-only values as absent', () => {
    vi.stubGlobal('__APP_VERSION__', '');
    vi.stubEnv('VITE_BUILD_SHA', '   ');
    vi.stubEnv('VITE_BUILD_RUN', '');

    expect(getBuildInfo().isTracked).toBe(false);
    expect(getBuildInfo().label).toBe('local build');
  });

  it('trims surrounding whitespace off injected values', () => {
    vi.stubGlobal('__APP_VERSION__', VERSION);
    vi.stubEnv('VITE_BUILD_SHA', ` ${SHA} `);
    vi.stubEnv('VITE_BUILD_RUN', ' 412 ');

    const info = getBuildInfo();

    expect(info.sha).toBe(SHA);
    expect(info.label).toBe('v2026.11.0 · build 570fd98 · #412');
  });

  // A SHA shorter than 7 characters is not something CI produces, but slicing
  // must not invent characters or throw if one ever arrives.
  it('uses the whole SHA when it is shorter than seven characters', () => {
    vi.stubGlobal('__APP_VERSION__', '');
    vi.stubEnv('VITE_BUILD_SHA', 'abc12');
    vi.stubEnv('VITE_BUILD_RUN', '7');

    expect(getBuildInfo().label).toBe('build abc12 · #7');
  });

  describe('release number', () => {
    it('puts the version in front of an untracked build', () => {
      vi.stubGlobal('__APP_VERSION__', VERSION);
      vi.stubEnv('VITE_BUILD_SHA', undefined);
      vi.stubEnv('VITE_BUILD_RUN', undefined);

      expect(getBuildInfo().label).toBe('v2026.11.0 · local build');
    });

    it('leaves the v-part out when there is no version', () => {
      vi.stubGlobal('__APP_VERSION__', '');
      vi.stubEnv('VITE_BUILD_SHA', SHA);
      vi.stubEnv('VITE_BUILD_RUN', '412');

      const info = getBuildInfo();

      expect(info.version).toBe('');
      expect(info.label).toBe('build 570fd98 · #412');
    });

    it('does not throw when the define is missing altogether', () => {
      vi.stubGlobal('__APP_VERSION__', undefined);
      vi.stubEnv('VITE_BUILD_SHA', undefined);
      vi.stubEnv('VITE_BUILD_RUN', undefined);

      expect(getBuildInfo().label).toBe('local build');
    });
  });
});
