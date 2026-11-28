# The dependency register gate, lockfile review and release SBOM in LVG — design

Date: 2026-11-28 · Repository: sgort/lvg · Base branch: `acc`
Source of the gate: linked-data-explorer `67bd0ae` (#368), as ported to ttl-editor `3d6295f` (#276) and
ronl-business-api `85b0718` (#503). Its design: linked-data-explorer
`docs/superpowers/specs/2026-11-27-dependency-register-gate-design.md`.

## 1. Intent

In the other three repositories a new direct dependency now blocks the merge until a committed,
evidence-checked assessment exists, and every package version a lockfile adds or changes must be at least
14 days old (ICTU recommendations 1 and 6). LVG has neither. Bringing it the same gate means the five
repositories that share this pipeline answer R1 and R6 the same way.

The owner's reason for the timing (2026-11-28): the SBOM workflow, the quarterly dependency review and
the lockfile review were skipped to get LVG's initial release running quickly; LVG now adopts the IOU
metrics. So all three come in together, and with the SBOM comes a version number per release (ICTU
recommendation 10: an SBOM per released version, kept analysable).

## 2. What is true today

- **No lockfile review.** `SECURITY-PIPELINE.md` "Deliberately left out" (line 153) lists "the quarterly
  dependency review, the lockfile review job" among the ttl-editor parts not used here. So LVG has no
  `lockfile-diff.mjs`, no `lockfile-review.json`, no `dependency-review.yml`, and the gate (which imports
  from both scripts) has nothing to run in.
- **Two npm projects, two lockfiles.** The root app (`property-dashboard`: 8 runtime dependencies, React,
  React Router, the LUX design system, zod) and `api/` (`lvg-api`: Azure Functions, `yaml`; dev:
  Spectral, ajv, Vitest). Each has its own `package-lock.json`.
- **Cooldown at the package manager.** `.npmrc` has `min-release-age=14`; `.nvmrc` is 24.22.2 (npm
  11.19.1, which enforces it). The `.npmrc` header repeats the claim that Renovate retries "without the
  cutoff when npm answers ETARGET", which is not true when `.npmrc` sets `min-release-age` (corrected in
  ronl-business-api #501).
- **Renovate.** `minimumReleaseAge` 14 days; `vulnerabilityAlerts` with `minimumReleaseAge: null` and
  label `security` — the label the gate's Renovate route relies on.
- **Required checks.** Ruleset `acc supply-chain gate` (27549985): `audit`, `scan`, `Build and deploy ACC`.
  `main promotion gate` (27549986): `audit`, `scan`. The `audit` job in `zizmor.yml` already runs on every
  pull request with no paths filter, and the workflow has no `concurrency` cancel of the kind that blocked
  linked-data-explorer #368.
- **Style.** Prettier with single quotes and print width 100, the same as ttl-editor.
- **Owner rules (`CLAUDE.md`).** The owner runs `npm ci` (root and `api/`) and merges every pull request;
  ask before every commit; no attribution; never bypass hooks.

## 3. Approaches

|                                                                                       | What                                                                                                                                         | Trade-off                                                                                                                        |
| ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| **(A) Port the whole review: lockfile review + gate + quarterly review** — **chosen** | The same three scripts as the other repositories, a `lockfile-review` job for each lockfile, `dependency-review.yml`, a register per project | Reverses the "deliberately left out" decision for two of its items; one more required check to add. Same code as the other four. |
| (B) Gate only, without the lockfile review                                            | A trimmed `dependency-gate.mjs` without `lockfile-diff.mjs`                                                                                  | A fork of a shared script; loses the origin and integrity checks the review brings. Rejected.                                    |
| (C) Not carried over, written down                                                    | Nothing built                                                                                                                                | LVG stays the one npm repository where a dependency can arrive unassessed.                                                       |

The user chose (1) on 2026-11-28: LVG now, CPRMV (Python) as a separate design; then brought the SBOM
workflow in scope too.

For the SBOM, which is keyed on the package version:

|                                                                      | What                                                                                            | Trade-off                                                                  |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| (a) The full release process                                         | CalVer, a changelog, a `/bump-release` command                                                  | Full alignment, but a changelog format, a command and somewhere to show it |
| **(b) CalVer version + SBOM per release, no changelog** — **chosen** | A small release pull request sets the version in the root `package.json` and commits both SBOMs | Meets R10 now; (a) can follow without rework                               |
| (c) SBOM artifact per `main` commit                                  | Nothing committed per version                                                                   | Artifacts expire after 90 days; does not meet R10                          |

The user chose (b) on 2026-11-28.

_Note, 28 November 2026 — decision (a) in the final review:_ `api/` keeps its own SemVer. Its
`package.json` version (1.4.0 today) is the API contract version, not a product version:
`api/test/examples.test.js` requires it to equal `api/openapi.yaml`'s `info.version`,
`api/src/core/contract.js` sends it as the `API-Version` header, and `api/README.md` ("Versiebeleid")
governs it as SemVer. Writing CalVer into it would break that test and tell API clients a contract
changed when it had not. So a release moves only the root `package.json` and `package-lock.json` to
CalVer, and the header shows that product version. The api SBOM keeps the contract version in its file
name (`lvg-api-1.4.0.cdx.json`); §4.6 says how it is kept current.

## 4. Design

### 4.1 Scripts — copied, not changed

`scripts/lockfile-diff.mjs`, `scripts/dependency-gate.mjs`, `scripts/dependency-review.mjs` and their three
`.test.mjs` files, taken from ttl-editor at `3d6295f`, which already carries this repository's Prettier
style. Each header names its source ("Copied from linked-data-explorer 67bd0ae."). No change to their
behaviour: everything LVG needs is expressed through their existing options (`--config`, `--register`,
lockfile paths).

### 4.2 Two lockfiles, two registers

The scripts compare one base lockfile with one head lockfile, and a register's root manifest is spelled
`(root)`, which both projects would claim. So each project gets its own:

| Project | Lockfile                | Register                       | Policy                          |
| ------- | ----------------------- | ------------------------------ | ------------------------------- |
| app     | `package-lock.json`     | `dependency-register.json`     | `lockfile-review.json`          |
| api     | `api/package-lock.json` | `api/dependency-register.json` | `lockfile-review.json` (shared) |

One `lockfile-review.json` at the root: the licence allow-list and `minReleaseAgeDays: 14` apply to both.
The allow-list is the other repositories' permissive set plus `EUPL-1.2`, added by the owner on 28 November
2026: it is the EU's open-source licence, used by the LUX and Utrecht design-system packages LVG runs on.
LUX's custom `SEE LICENSE IN LICENSE.md` and MPL-2.0 stay off on purpose, so a new one gets looked at.
Its `$comment` names linked-data-explorer's `docs/dependency-criteria.md`, which stays the one copy.

### 4.3 The `lockfile-review` job

A new job in `zizmor.yml` named `lockfile-review`, ported from ttl-editor's (same steps: script tests,
`--check-register` before the early exit, `lockfile-diff.mjs`, then the gate, the larger status wins, one
combined comment), run **once per project** — a matrix over `{app: ., api: api}` or two sequential passes
in one step. _My call:_ one job with two passes, so there is one required check name (`lockfile-review`) and
one comment (`<!-- lockfile-review -->`) with a section per project. Each pass exits early when its own
lockfile is unchanged. The comment job is ported likewise. Permissions: `contents: read`, `issues: read`,
`pull-requests: read`; values through `env:` only.

### 4.4 Quarterly review

`dependency-review.yml` from ttl-editor, run for both lockfiles (two invocations writing two sections of
one quarterly issue), listing open overrides, `replace` outcomes and the previous quarter's Renovate
security exceptions per register.

### 4.5 The registers start empty

Unlike the other three, LVG never had the checklist, so there are no dependencies that arrived
"unassessed under the checklist" to record retroactively. Both registers start with
`"dependencies": []`, and the gate assesses every new direct dependency from the merge on. _My call;_ the
alternative — assessing all 8 + 2 runtime and the dev dependencies now — is larger than the gap it closes,
and the quarterly review already covers maintenance of what is there.

### 4.6 Versions and the release SBOM

- **Version.** CalVer `YYYY.MM.patch`, the same sequence rule as the other repositories, in the root
  `package.json` (`property-dashboard`) and `package-lock.json` (the top-level `version` and
  `packages[""].version`), set by hand. Never `npm version`: it coerces to strict SemVer and writes a
  zero-padded month like `2026.08.3` as `2026.8.3` (linked-data-explorer's bump-release, step 4). The root
  version is the product version. `api/` keeps its contract SemVer (`lvg-api` 1.4.0 today), governed by
  `api/README.md` ("Versiebeleid"): a release does not touch it (decision (a), note under §3).
- **Script.** `scripts/write-sbom.mjs` and `scripts/write-sbom.test.mjs` from ttl-editor at `3d6295f`,
  unchanged. It works relative to the current directory, so run from the root it writes
  `docs/sbom/property-dashboard-<version>.cdx.json`, and run from `api/`
  (`cd api && node ../scripts/write-sbom.mjs`) it writes `api/docs/sbom/lvg-api-<contract version>.cdx.json`.
  `npm run sbom` / `sbom:check` at the root do both.
- **Workflow.** `sbom.yml` from ttl-editor, run for both projects: on a pull request that changes a
  version's SBOM file, the strict `--check` for that project; on the push to `main`, `--verify-release`
  for both (missing → fail, drift → warning); both documents uploaded as artifacts. Its Node pin is the
  repository's (24.22.2 today), and the SBOM must be generated with the npm that Node bundles (the
  ronl-business-api lesson from #384).
- **The release pull request.** Before each promotion to `main`: a small pull request into `acc` that
  sets the next CalVer version in the root `package.json` and `package-lock.json`, and commits the two
  SBOMs. The api SBOM is regenerated under its contract version: when `api/package-lock.json` has moved
  since the file was written, the release pull request changes it and `release-sbom` checks it strictly;
  when the contract version itself moves (an API release under `api/README.md`'s policy), its SBOM gets a
  new file name.
  `docs/runbook.md` gains that step. The first release is **2026.11.0** (or the month it is cut), in its
  own pull request after this change merges, so its SBOMs describe the lockfiles as they then are. _My
  call:_ not in this pull request, which changes no lockfile and should not also be a release.
- `release-sbom` is not made a required check, as in the other repositories.

### 4.6a The release number in the header

The owner asked (2026-11-28) that the yellow stand-in header on ACC and PROD, which today ends in
`lvg.open-regels.nl · build c8bf7ae · #28` (`src/lib/buildInfo.ts`, rendered by `src/frame/StandInFrame`),
also show the CalVer release:

```
lvg.open-regels.nl · v2026.11.0 · build c8bf7ae · #28
```

- **Source of the number:** `package.json`'s `version`, injected at build time as `__APP_VERSION__`
  through `define` in `vite.config.js` — the way ronl-business-api's public site does it
  (`packages/public-site/vite.config.ts:14`). Nothing is derived from git, the rule `buildInfo.ts`
  already states.
- **`getBuildInfo()`** gains a `version` field and puts `v<version>` before the build part of `label`. A
  local build shows `v<version> · local build`: the version is known locally, the provenance is not. The
  `buildInfo.ts` header comment ("LVG makes no versioned releases") is updated: the version says which
  release, the SHA and run say which build of it.
- **Tests:** `src/lib/buildInfo.test.ts` (version present in tracked and untracked labels) and
  `src/frame/StandInFrame.test.tsx` (the header renders it); a type declaration for `__APP_VERSION__`
  (`src/vite-env.d.ts` or alongside), and the same `define` in the Vitest config if it is separate.
- **Until the first release** the header shows `v1.0.0`, the current `package.json` value; the first
  release pull request (2026.11.0) changes it. Accepted: the gap is one pull request long.
- It is a UI change, so `npm run test:e2e` runs before the commit (allowed here, `CLAUDE.md`), and the
  owner does the visual check on ACC.

### 4.7 Documentation

- `SECURITY-PIPELINE.md`: remove "the SBOM workflow, the quarterly dependency review, the lockfile review
  job" from "Deliberately left out"; what stays there is the GitLab mirror and the changelog with a
  release command (approach (a)). Add sections "New dependencies: the register gate" and "Release SBOM",
  and the new checks in "Checks".
- `docs/runbook.md`: the release pull request before a promotion.
- `.npmrc` header: drop the ETARGET-retry claim; say the PR-time cooldown check covers `npm ci`.
- `CLAUDE.md`: no change.

### 4.8 The required check (owner)

For the gate to block, `lockfile-review` must be added to the `acc supply-chain gate` ruleset. That is a
GitHub setting, done by the owner after the pull request has run the job once (a required check that has
never reported blocks every pull request).

## 5. Goals, non-goals, anti-goals

- **Goals:** a new direct dependency in either project, and any too-young version in either lockfile, blocks
  `lockfile-review`; the same logged ways through; the docs say so.
- **Non-goals:** CPRMV (separate, Python design); the GitLab mirror, and a changelog with a release
  command (approach (a)), which LVG still leaves out; changing the shared scripts.
- **Anti-goals:** a fork of the shared scripts; a gate that one lockfile can bypass; a new required check
  that blocks before it has ever run.

## 6. Done when

- On a pull request, `lockfile-review` reviews both lockfiles and passes on this change (no new
  dependency, no lockfile change).
- A throwaway draft pull request that adds a dependency to `api/` without an entry fails the check.
- `sbom.yml` runs on this pull request (its own files changed) and its generator tests pass.
- The yellow header on ACC shows `v<version> · build <sha> · #<run>`; after the first release it reads
  `v2026.11.0`, and the same on PROD after the promotion.
- `SECURITY-PIPELINE.md`, `.npmrc` and `docs/runbook.md` say what is true; the owner has added the
  required check.
- The first release pull request (2026.11.0) moves the root from 1.0.0 to CalVer, leaves `api/` at its
  contract version, carries both SBOMs (`property-dashboard-2026.11.0.cdx.json` and
  `lvg-api-1.4.0.cdx.json`) and passes the strict check, and the promotion's `--verify-release` passes on
  `main`.
