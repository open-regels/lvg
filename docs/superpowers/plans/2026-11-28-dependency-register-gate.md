# Dependency register gate, lockfile review and release SBOM in LVG — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** LVG gets the same `lockfile-review` (with the dependency register gate), quarterly dependency review and per-release SBOM as ttl-editor, linked-data-explorer and ronl-business-api, plus the CalVer release number in the yellow header.

**Architecture:** The shared scripts are copied unchanged from ttl-editor (same Prettier style). One `lockfile-review` job reviews two lockfiles (root app and `api/`), each with its own register; `sbom.yml` and `dependency-review.yml` likewise cover both projects. The version comes from `package.json` via a Vite `define`.

**Tech Stack:** Node 24.22.2 ESM scripts (self-contained `*.test.mjs`), GitHub Actions, Vite + Vitest + React (TypeScript), Playwright.

**Spec:** `docs/superpowers/specs/2026-11-28-dependency-register-gate-design.md`

## Global Constraints

- Source of every shared script: `C:\Users\gorts01\Development\ttl-editor` at `origin/acc` (contains the port `3d6295f`). Copy byte-identical: LVG's `.prettierrc` matches ttl-editor's (single quotes, print width 100). The scripts already name their source ("Copied from linked-data-explorer 67bd0ae."). No behavioural change to any shared script.
- Projects: **app** = root (`package.json` `property-dashboard`, `package-lock.json`, register `dependency-register.json`); **api** = `api/` (`lvg-api`, `api/package-lock.json`, register `api/dependency-register.json`). One `lockfile-review.json` at the root for both.
- Registers start as `{ "$comment": …, "dependencies": [], "cooldownOverrides": [] }` (spec §4.5).
- Workflow values through `env:` only; no `labeled`/`unlabeled` trigger; job permissions minimal.
- CalVer `YYYY.MM.patch` in the root only (`package.json` and `package-lock.json`, top-level and `packages[""]`), set by hand, never `npm version`. `api/` keeps its contract SemVer (1.4.0 today; `api/README.md`, "Versiebeleid"), which `api/test/examples.test.js` ties to `api/openapi.yaml`'s `info.version` (spec §3 note, decision (a) of 28 November 2026).
- `CLAUDE.md` rules: **no commits by implementers** (stage only; the controller asks the owner before every commit); never `npm ci` (the owner runs it, root and `api/`); never start/stop the dev server; never bypass hooks; no Claude attribution; the owner merges every PR. `npm run test:e2e` may be run (Playwright's own preview server on 4173).

## Review Focus

1. A PR changing only `api/package-lock.json`: the app pass exits early, the api pass runs, the combined comment and status come from the api pass — test by simulating the step (Task 2).
2. A malformed `api/dependency-register.json` on a PR that changes no lockfile: still fails (`--check-register` for both registers before any early exit) — Task 2.
3. A release PR that changes only `api/docs/sbom/…`: only the api SBOM gets the strict check; on `main`, a missing app or api SBOM for the current version fails `--verify-release` — Task 3.
4. Local build with no `VITE_BUILD_*`: header reads `v<version> · local build`, never blank — Task 4.
5. `__APP_VERSION__` undefined in Vitest (no `define`): tests must not crash on a ReferenceError — Task 4.

---

### Task 1: Shared scripts, policy and empty registers

**Files:**

- Create: `scripts/lockfile-diff.mjs`, `scripts/lockfile-diff.test.mjs`, `scripts/dependency-gate.mjs`, `scripts/dependency-gate.test.mjs`, `scripts/dependency-review.mjs`, `scripts/dependency-review.test.mjs`, `scripts/write-sbom.mjs`, `scripts/write-sbom.test.mjs` (copies)
- Create: `lockfile-review.json` (ttl-editor's allow-list and `minReleaseAgeDays: 14`; `$comment` naming linked-data-explorer's `docs/dependency-criteria.md`), `dependency-register.json`, `api/dependency-register.json`
- Modify: `package.json` scripts: `"sbom": "node scripts/write-sbom.mjs && cd api && node ../scripts/write-sbom.mjs"`, `"sbom:check": "node scripts/write-sbom.mjs --check && cd api && node ../scripts/write-sbom.mjs --check"`, `"test:scripts"` running the four `*.test.mjs`
- Modify: `eslint.config.*` / `.prettierignore` only if the new `.mjs` files fail `npm run lint` or `check-format` for a config reason (report it rather than editing the scripts)

- [x] Copy the eight files from ttl-editor `origin/acc` (`git -C ../ttl-editor show origin/acc:scripts/<f>`); `git diff --no-index` against ttl-editor's copies shows no difference.
- [x] Write the three JSON files; `node scripts/dependency-gate.mjs --check-register` and `node scripts/dependency-gate.mjs --check-register --register api/dependency-register.json` both exit 0.
- [x] `npm run test:scripts` → lockfile-diff 84, dependency-gate 130, dependency-review 49, write-sbom 7 PASS (counts as in ttl-editor). The gate's CLI tests read `lockfile-review.json` from the cwd, so it must exist first.
- [x] `npm run lint`, `npm run check-format` clean. Stage; report.

### Task 2: `lockfile-review` job and quarterly review

**Files:**

- Modify: `.github/workflows/zizmor.yml` (new jobs `lockfile-review` and `lockfile-review-comment`, ported from ttl-editor `origin/acc`)
- Create: `.github/workflows/dependency-review.yml` (from ttl-editor, both projects)

**Interfaces:** CLI as in ttl-editor: `lockfile-diff.mjs <base> <head> --config lockfile-review.json --out … --comment …`; `dependency-gate.mjs <base> <head> --config lockfile-review.json --register <file> --out …`; `dependency-gate.mjs --check-register --register <file>`; `combineComment()` exported from `dependency-gate.mjs`; `dependency-review.mjs --lockfile <f> --register <f> --out <f>`.

- [x] **Job `lockfile-review`** (name exactly `lockfile-review`), steps:
  1. tests: `node scripts/dependency-gate.test.mjs` and `node scripts/lockfile-diff.test.mjs`;
  2. `--check-register` for **both** registers (before any early exit);
  3. one step that loops over `app:.` and `api:api`: for each, if the project's `package-lock.json` is unchanged against `BASE_SHA`, print "unchanged" for it and continue; otherwise fetch the base lockfile (or an empty `{"lockfileVersion":3,"packages":{}}` if absent), run `lockfile-diff.mjs` then `dependency-gate.mjs` with that project's register, capture both statuses with `|| status=$?`, and build that project's section with `combineComment()`;
  4. join the sections into **one** comment that starts with `<!-- lockfile-review -->` exactly once (a `### app` / `### api` heading per section), truncated to the comment limit as a whole; write `changed` (true if either changed) and `report` outputs with the random-delimiter pattern; exit with the worst status of all passes.
     Env: `BASE_SHA`, `GITHUB_TOKEN: ${{ github.token }}`, `PR_AUTHOR`, `PR_NUMBER`. Permissions `contents: read`, `issues: read`, `pull-requests: read`.
- [x] **Job `lockfile-review-comment`** as in ttl-editor (`!cancelled()`, same-repo only, PATCH-or-POST by marker).
- [x] **`dependency-review.yml`**: ttl-editor's, with the evidence step run twice (`--lockfile package-lock.json --register dependency-register.json` and `--lockfile api/package-lock.json --register api/dependency-register.json`), both reports in one quarterly issue body under `## app` / `## api`.
- [x] Validate: js-yaml parse of both workflows (`node -e "require('js-yaml')…"` if js-yaml is in node_modules, else ttl-editor's); `uvx zizmor@1.29.0 --offline` on both → no new findings; `bash -n` on the extracted run block.
- [x] **Simulate** the step locally (bash, `RUNNER_TEMP`/`GITHUB_OUTPUT`/`GITHUB_STEP_SUMMARY` in a scratch dir; `BASE_SHA=origin/acc`): (a) no lockfile change → `changed=false`, exit 0; (b) a scratch copy where only `api/package-lock.json` gains a manifest dependency → exit 1, comment names it under `### api`, marker appears once (Review Focus 1); (c) a malformed `api/dependency-register.json` → exit 2 before the loop (Review Focus 2). Restore the tree afterwards.
- [x] Stage; report.

### Task 3: `sbom.yml` for both projects

**Files:**

- Create: `.github/workflows/sbom.yml` (from ttl-editor, `node-version` = LVG's `.nvmrc` literal `24.22.2`)

- [x] Steps: test the generator; on `push` to `main`: `node scripts/write-sbom.mjs --verify-release` and `(cd api && node ../scripts/write-sbom.mjs --verify-release)`; on `pull_request`: for each project, `--print-path` (run from its directory, prefix `api/` for the api path), and if that path is among the PR's files run `--check` for it, else say it is not a release bump (Review Focus 3); generate both; upload `docs/sbom/*.cdx.json` and `api/docs/sbom/*.cdx.json` as one artifact.
- [x] `paths:` filter for `pull_request`: the workflow, `scripts/write-sbom*.mjs`, `docs/sbom/**`, `api/docs/sbom/**`.
- [x] Validate as in Task 2. Locally: `npm run sbom` writes `docs/sbom/property-dashboard-1.0.0.cdx.json` and `api/docs/sbom/lvg-api-1.4.0.cdx.json` — **do not stage these** (the first release writes the real ones); delete them after checking `npm run sbom:check` exits 0.
- [x] Stage the workflow only; report.

### Task 4: Release number in the header

**Files:**

- Modify: `vite.config.js` (`define: { __APP_VERSION__: JSON.stringify(<package.json version>) }`, read with `readFileSync` + `JSON.parse` or a JSON import), `src/vite-env.d.ts` (`declare const __APP_VERSION__: string;`), `src/lib/buildInfo.ts`, `src/lib/buildInfo.test.ts`, `src/frame/StandInFrame.test.tsx` (and `StandInFrame.tsx` only if it formats the label itself)

**Interfaces:** `getBuildInfo(): BuildInfo` gains `version: string`; `label` = `v<version> · build <shortSha> · #<run>` when tracked, `v<version> · local build` when not. The version is read through a safe accessor (`typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : ''`); an empty version leaves the label without the `v…` part.

- [x] Failing tests first: `buildInfo.test.ts` — tracked label is `v2026.11.0 · build 570fd98 · #412` with the version stubbed (`vi.stubGlobal('__APP_VERSION__', '2026.11.0')`); untracked label `v2026.11.0 · local build`; no version → label as today (Review Focus 5). `StandInFrame.test.tsx` — the header renders the version.
- [x] Implement; update the `buildInfo.ts` header comment (version = which release, SHA + run = which build of it).
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run check-format`; then `npm run test:e2e` (Playwright's own preview on 4173; never the owner's dev server) — all green. Check the built header text in `dist/` or via the preview.
- [x] Stage; report.

### Task 5: Documentation

**Files:**

- Modify: `SECURITY-PIPELINE.md` ("Deliberately left out": keep only the GitLab mirror and a changelog/release command; "Checks": `lockfile-review`, `release-sbom`, the quarterly review; new sections "New dependencies: the register gate" and "Release SBOM" adapted from ttl-editor's, with LVG's two projects and the owner's required-check step), `.npmrc` header (drop the ETARGET-retry claim; Renovate passes no `--before` when `min-release-age` is set; the PR-time cooldown check covers `npm ci`), `docs/runbook.md` (new "Release" step before each promotion: next CalVer in the root `package.json` and `package-lock.json` only, never `npm version`; `api/` follows its own SemVer policy and its SBOM is regenerated under its contract version; `npm run sbom`, `npm run sbom:check` with the npm bundled with `sbom.yml`'s Node, one PR into `acc`; header shows the version)

- [x] Write; `npm run check-format` clean. Stage; report.

### Task 6: Pull request, proof, required check, first release

- [ ] Batch end: the owner runs `npm test`, `npm run test:scripts`, and checks the header locally; green → controller asks to commit (spec + plan + Tasks 1–5), push `feat/dependency-register-gate`, open the PR into `acc`.
- [ ] On the PR: `lockfile-review` runs (both passes "unchanged"), `release-sbom` runs its generator tests. Controller asks before a throwaway draft PR (base: this branch) that adds a dependency to `api/package.json` + `api/package-lock.json` without an entry, created through the GitHub API so no local install changes (as linked-data-explorer #369); confirm the failure, close it, delete its branch.
- [ ] After the owner merges: the owner adds `lockfile-review` to the `acc supply-chain gate` ruleset (27549985).
- [ ] First release PR `chore/release-2026.11.0`: version 2026.11.0 in the root `package.json` and `package-lock.json` only (top-level and `packages[""]`; root moves from 1.0.0), `api/` left at its contract version, `npm run sbom` with the npm bundled with Node 24.22.2 (11.19.1), `npm run sbom:check` (writes `property-dashboard-2026.11.0.cdx.json` and `lvg-api-1.4.0.cdx.json`), format; owner's tests; ask to commit; PR into `acc`. After its merge the ACC header reads `v2026.11.0`; the promotion to `main` passes `--verify-release`.
