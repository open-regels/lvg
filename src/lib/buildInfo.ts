/**
 * Which RELEASE and which BUILD of the site is running.
 *
 * The version comes from package.json (vite.config.js injects it as
 * __APP_VERSION__) and is bumped at release time, so it says which release this
 * is. It cannot say which build of it: ACC and the stable release can serve
 * different builds of the same version, and redeploying unchanged code produces
 * a new artifact with the same version. So the version is the release, and the
 * SHA and run number are the build of it. The SHA says what was built; the run
 * number distinguishes two builds of identical code.
 *
 * Both are injected at build time by .github/workflows/azure-lvg-{acc,stable}.yml,
 * on the build step, because the runner builds this app and the deploy action is
 * passed skip_app_build: true. Nothing is derived from git here: a build id that
 * silently fails to resolve is worse than none.
 *
 * Ported from ronl-business-api packages/public-site/src/lib/buildInfo.ts.
 */
export type BuildInfo = {
  /** Release number from package.json (no leading "v"), or '' when not injected. */
  version: string;
  /** Full 40-character commit SHA, or '' when not injected. */
  sha: string;
  /** First 7 characters of the SHA, or '' when not injected. */
  shortSha: string;
  /** GitHub Actions run number, or '' when not injected. */
  run: string;
  /** True only when both values are present. */
  isTracked: boolean;
  /** Ready to render. Never blank. */
  label: string;
};

/** The injected release number. A missing define reads as '' instead of throwing. */
function readVersion(): string {
  return typeof __APP_VERSION__ === 'string' ? __APP_VERSION__.trim() : '';
}

/** Version prefix for the label: 'v2026.11.0 · ', or nothing without a version. */
function withVersion(version: string, rest: string): string {
  return version ? `v${version} · ${rest}` : rest;
}

const UNTRACKED: Omit<BuildInfo, 'version' | 'label'> = {
  sha: '',
  shortSha: '',
  run: '',
  isTracked: false,
};

/**
 * Read the injected build identifiers and describe them.
 *
 * The env is read on every call rather than captured at module scope, so tests
 * can stub it per case.
 *
 * Half-configured counts as untracked. A run number with no SHA implies a
 * provenance the bundle does not have, and a SHA with no run number cannot tell
 * two builds of the same commit apart. Either way the answer is 'local build'.
 * The version does not affect that: it is a property of the source, not of how
 * the bundle was built.
 */
export function getBuildInfo(): BuildInfo {
  const version = readVersion();
  const sha = (import.meta.env.VITE_BUILD_SHA ?? '').trim();
  const run = (import.meta.env.VITE_BUILD_RUN ?? '').trim();

  if (!sha || !run) {
    return { ...UNTRACKED, version, label: withVersion(version, 'local build') };
  }

  const shortSha = sha.slice(0, 7);
  const label = withVersion(version, `build ${shortSha} · #${run}`);
  return { version, sha, shortSha, run, isTracked: true, label };
}
