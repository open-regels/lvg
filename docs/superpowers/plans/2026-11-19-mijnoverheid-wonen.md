# MijnOverheid Wonen Implementation Plan, iterations 1 and 2

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the MijnOverheid Wonen content pages on LUX, the NL Design System implementation MijnOverheid uses, in strict TypeScript, backed by a thin LVG API, with roof insulation advice from Operaton and a mocked consent step working from start to finish.

**Architecture:** Part 1 adds the LVG API in `api/`: OpenAPI contract first, plain core handlers, mock sources, the Operaton call moved from the browser, Azure Functions adapters, a Vite plugin for local development, and CI. Part 1b (iteration 2) adds what Logius's conditions of 11 November 2026 ask of the contract and fixes the review findings in #35. Part 2 replaces the single page with a React Router app in TypeScript on LUX: a validated API client, layered pages, the stand-in frame, a strict CSP, Playwright walkthroughs, and the six designed pages. Part 3 adds Dakisolatie and the consent steps and removes the old code. Part 4 adds Beheer gegevens (the consent overview, its log, withdrawal and a CSV export) and fixes the design of the Part 3 pages. The port to the MijnOverheid codebase is issue #37, not this plan.

**Tech Stack:** React 18, TypeScript (strict), React Router 7, LUX components, tokens and font, SCSS modules, zod, Vite 8, Vitest 5 (Node for the API, jsdom for pages), Testing Library, axe, Playwright with `@axe-core/playwright`, Azure Functions v4 on Node 22 as SWA managed functions, Spectral with the ADR ruleset, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-11-19-mijnoverheid-wonen-ux-design.md`

**Runbook:** `docs/runbook.md` describes the iteration loop. Parts 0 and 1 are iteration 1 and are done; Parts 1b to 4 are iteration 2. Their history is kept as written.

## Global Constraints

- **Commits:** ask the owner before every `git commit`. Stage, report, stop. One message may approve several named commits.
- **Merges:** the owner merges every pull request. Never push to `acc` or `main`.
- **Attribution:** no Claude attribution anywhere: not in commits, pull requests, issues, comments or files. The owner opens pull requests and issues.
- **Gates:** never `--no-verify`, `HUSKY=0` or `SKIP=`. A failing hook is reported, not bypassed.
- **Dev server and installs:** never start or stop the dev server, and never run `npm ci`. The owner stops the server before dependency changes and runs `npm ci` (root and `api/`) when asked. New dependencies are added with `npm install`, which respects the 14-day cooldown in `.npmrc`; a version npm refuses under the cooldown is not forced.
- **Browser checks:** browser automation is allowed in this repository (owner, 20 November 2026). The builder runs `npm run test:e2e` (its own preview server on port 4173, never the owner's dev server) before asking to commit a UI change, and may check pages in a browser. The owner still does the visual design check; CI runs the walkthroughs on every pull request.
- **Branches:** each part branches from an up-to-date `acc`, in the main checkout, with no worktree.
- **Naming:** `main` is the "stable release", never "production".
- **Language:** code, comments and docs in English. Interface copy in Dutch, exactly as in the spec.
- **Business rules:** none in `src/`. Cost figures, target values, thresholds, status rules and allowed actions live in `api/`. `src/lib/format.ts` only formats with `Intl`.
- **Front-end layers:** only `src/api/` fetches, and it validates every response with zod. Pages get data from loaders; features and UI components take data and text as props. Browser storage is never read while rendering.
- **Styling:** LUX components and `--lux-*` tokens, SCSS modules, no global CSS beyond `src/styles/global.scss`, no `style` attributes or inline scripts (strict CSP).
- **TypeScript:** new code in `src/` and `e2e/` is TypeScript with `strict`; `npm run typecheck` and `eslint --max-warnings 0` pass.
- **Operaton:** called only from `api/`. `OPERATON_BASE_URL` is `https://operaton.open-regels.nl/engine-rest` on Azure. `localhost:8081`, `demo:demo` and any Operaton URL never appear in `dist/`.
- **Privacy:** no address, BSN or other personal data in URLs, logs or browser storage. Woning ids are opaque.
- **API runtime:** everything in `api/` must run on Node 22; the front-end toolchain stays on the Node in `.nvmrc`.
- **Tests:** Vitest, importing from `vitest` explicitly. API tests run in Node; component and page tests use `// @vitest-environment jsdom` per file and check axe. Fixtures come from the contract's examples, not hand-written data. Walkthroughs are Playwright in `e2e/`.

## Review Focus

1. **Business logic creeping into `src/`:** any arithmetic, comparison or constant that changes meaning. Search `src/` for numbers other than layout values in review.
2. **Single property redirect:** must replace history, or Back loops. Covered in Task 21.
3. **Consent button:** disabled until the box is ticked, and explained to screen readers. Covered in Task 25.
4. **Operaton down:** Dakisolatie must show the API's `burgerActie` and hide the action button, not crash. Covered in Tasks 6 and 24.
5. **Scenario header in production:** ignored unless `LVG_SCENARIOS=on`. Covered in Task 3.
6. **Frame independence:** content pages must not import from `src/frame/`. Covered by a lint rule in Task 15.
7. **DMN patch:** existing outputs must not change, and the API must not invent a recommendation when the DMN gives none. Covered in Tasks 5 and 6.
8. **Contract drift:** zod schemas must mirror `api/openapi.yaml`; both are checked against the contract's examples. Covered in Tasks 11 and 16.
9. **CSP:** no page may need `unsafe-inline` or `unsafe-eval`. Covered in Tasks 19 and 20; every walkthrough fails on a CSP violation.
10. **Layering:** no `fetch` outside `src/api/`, no copy inside UI components. Covered by lint rules in Task 15 and the component tests in Task 17.

---

## Part 0: Documents and clean-up

### Task 0: Publish the design, plan, runbook and CLAUDE.md

Prepared on 19 November 2026 in the planning session, which could not run git. The files are
in the owner's working tree; the owner runs the git steps.

Branch: `docs/mijnoverheid-wonen` from `acc`.

**Files:**

- Create: `CLAUDE.md`, `docs/superpowers/specs/2026-11-19-mijnoverheid-wonen-ux-design.md`, `docs/superpowers/plans/2026-11-19-mijnoverheid-wonen.md`, `docs/runbook.md`, and the Figma exports in `docs/LVG - Wonen - MijnOverheid - Web - G&B/`
- Modify: `docs/superpowers/specs/2026-11-18-frontend-foundation-design.md` (status line only)
- Delete: `docs/Mock-up/` (decision of 19 November 2026)

- [x] **Step 1:** Write the documents and `CLAUDE.md`, and change the foundation spec's status line.
- [x] **Step 2:** Owner: create the branch, `git rm -r "docs/Mock-up"`, check `git grep -n "Mock-up" -- ':!docs/'` returns nothing, and stage the rest.
- [x] **Step 3:** Owner: commit `docs: add MijnOverheid Wonen design, plan, runbook and CLAUDE.md` and `docs: remove superseded Mijn Woning mock-ups`.
- [x] **Step 4:** Owner: push and open a pull request into `acc`. `CLAUDE.md` is not under `docs/` but ends in `.md`, so the deploy workflow still skips the build by design.
- [x] **Step 5:** After merge, the implementation session starts at Task 1.

---

## Part 1: LVG API

Branch: `feat/lvg-api` from `acc`.

### Task 1: API package and contract skeleton

**Files:**

- Create: `api/package.json`, `api/package-lock.json`, `api/host.json`, `api/.funcignore`, `api/openapi.yaml`, `api/.spectral.yaml`, `api/vitest.config.js`
- Modify: `.gitignore`, `.prettierignore` if needed, `eslint.config.mjs` (Node globals for `api/**`)

**Deviation agreed with the owner on 19 November 2026:** also create `api/.npmrc` with `min-release-age=14`. npm reads `.npmrc` from the package being installed, so the root cooldown does not apply inside `api/`.

- [x] **Step 1:** Ask the owner to stop the dev server. In `api/`, create `package.json` (`"type": "module"`, `"engines": { "node": ">=22" }`, `"main": "src/functions/*.js"`) with scripts `test` (`vitest run`) and `lint:contract` (`spectral lint openapi.yaml`). Install `@azure/functions`, `yaml` and, as dev dependencies, `vitest`, `@stoplight/spectral-cli`, `ajv`, `ajv-formats`.
- [x] **Step 2:** `host.json` with version 2.0 and the extension bundle `[4.*, 5.0.0)`. `.funcignore` excludes tests and `openapi.yaml` is kept.
- [x] **Step 3:** Ask the owner to download `https://static.developer.overheid.nl/adr/ruleset.yaml` to `api/.spectral.yaml` and to add a first comment line with the source URL and download date. Vendored so CI does not fetch rules from the network at lint time.
- [x] **Step 4:** Write `api/openapi.yaml` (OAS 3.0.3): `info` with title `LVG Wonen API`, `version: 1.0.0`, contact; server `/api/v1`; the endpoints in the spec's table with request and response schemas; `Accept-Language` parameter (enum `[nl]`, default `nl`) on every operation; `Content-Language` and `API-Version` response headers; responses 200/201, 400, 404, 406, 500, 503 with `application/problem+json` and the extra `burgerActie` property. Schema names in Dutch, matching the spec's example.
- [x] **Step 5:** Run `npm run lint:contract --prefix api`. Expected: no errors. Fix the contract, not the ruleset. Result on 19 November 2026: no errors; one warning, `servers-use-https`, because the server is the relative `/api/v1` this step prescribes.
- [x] **Step 6:** After owner go-ahead, commit `feat(api): add API package and OpenAPI contract`.

### Task 2: Core request handling

**Files:**

- Create: `api/src/core/http.js`, `api/src/core/http.test.js`, `api/src/core/router.js`, `api/src/core/router.test.js`, `api/src/core/contract.js`, `api/test/contract.js`

**Deviation agreed with the owner on 19 November 2026:** also modify `vite.config.js` to exclude `api/**` from the root Vitest run, so `npm test` runs only front-end tests and the API tests run once, through their own package.

**Interfaces:**

- Produces: `handle(request: { method, path, headers, body }) → Promise<{ status, headers, body }>`; `problem(status, title, detail, burgerActie)`; `contract.js` exports the parsed contract for `/api/v1/openapi.json`; `test/contract.js` exports `expectValidResponse(operationId, response)` using ajv on the contract's schemas.

- [x] **Step 1: Write failing tests:** unknown path gives 404 problem+json with `burgerActie`; `Accept-Language: en` gives 406; every response has `Content-Language: nl` and `API-Version: 1.0.0`; `GET /api/v1/openapi.json` returns the contract as JSON.
- [x] **Step 2:** Run `npm test --prefix api`. Expected: FAIL.
- [x] **Step 3:** Implement `http.js` and `router.js`: a small table of `{ method, pattern, operationId, handler }`, path parameters, header handling, and a catch-all that turns thrown errors into a 500 problem with `burgerActie: 'Probeer het later opnieuw.'`, logging the error without request data.
- [x] **Step 4:** Run tests. Expected: PASS.
- [x] **Step 5:** After owner go-ahead, commit `feat(api): add core request handling`.

### Task 3: Mock sources and scenarios

**Files:**

- Create: `api/src/mock/scenarios.js`, `api/src/sources/registers.js`, `api/src/sources/registers.test.js`, `api/src/core/scenario.js`, `api/src/core/scenario.test.js`
- Source for data: `src/services/mockPropertyData.js` (Rotterdam property and building data, contractors)

**Decision agreed with the owner on 19 November 2026:** the Rotterdam property keeps its existing mock values (WOZ € 317.000, cadastral size 158 m², label C, build year 1990); the design values only fill the fields it lacked. The other two properties use the design values, with invented postcodes, parcels and WOZ numbers. The photos use `public/foto-placeholder.svg`.

**Interfaces:**

- Produces: `resolveScenario(headers, env) → 'geen-woning' | 'een-woning' | 'drie-woningen'`; `registers.listWoningen(scenario)`, `getWoning(scenario, id)`, `getKadaster`, `getWoz`, `getEnergielabel`, `getDak`, `getAannemers`. All async; unknown id rejects with a not-found error.

- [x] **Step 1: Write failing tests:** the header is honoured only when `env.LVG_SCENARIOS === 'on'`; without it the scenario is `drie-woningen`; unknown scenario names fall back to `drie-woningen`; `een-woning` lists one property; `geen-woning` lists none; ids are opaque (no digits of a postcode or house number); returned objects are copies.
- [x] **Step 2:** Run tests. Expected: FAIL.
- [x] **Step 3:** Implement. The Rotterdam property gets id `w-7f3a`, the design's other two get `w-2c91` (Straatnaam 23, Drechtstad, label A, 1994) and `w-b04e` (Regenboogweg 9, Nintendorp, label C, 1967). The rental property from the design is not mocked: rental is out of scope. Give the Rotterdam property's building data a roof area, `dak.oppervlakte_m2`, separate from `gebouw.vloeroppervlakte_m2`; use 120 so today's results stay comparable. Fill the Kadaster, WOZ and energy label fields with the values shown in the designs; the photos use `public/perceel-1560.png` and a placeholder.
- [x] **Step 4:** Run tests. Expected: PASS.
- [x] **Step 5:** After owner go-ahead, commit `feat(api): add mock registers and scenarios`.

### Task 4: Register resources

**Files:**

- Create: `api/src/resources/wonen.js`, `woningen.js`, `kadaster.js`, `woz.js`, `energielabel.js`, each with a test

**Interfaces:**

- Consumes: Tasks 2 and 3.
- Produces: handlers for `getWonen`, `listWoningen`, `getWoning`, `getKadaster`, `getWoz`, `getEnergielabel`, registered in the router.

**Note, 19 November 2026:** the contract gained `adresMetPlaats` on `WoningInLijst`, because the list shows the address with the town (`Straatnaam 23, Drechtstad`). Copy and links that G&B or the open questions still have to supply are built as `{…}` placeholders, with links pointing to `#nog-niet-beschikbaar`.

- [x] **Step 1: Write failing tests**, one file per resource. Each asserts the fields the spec names for its page and calls `expectValidResponse`. Specifically: `listWoningen` returns `weergave` `direct`, `lijst` or `leeg` per scenario; `getWoning` returns four sections each with `status`; `getEnergielabel` returns `objectAanduiding`, a `geldigheid` status (`geldig` or `verlopen`, decided in the API from the dates), and the action `bekijk-dakisolatie` only for a property with building data.
- [x] **Step 2:** Run tests. Expected: FAIL.
- [x] **Step 3:** Implement. Dates go out as ISO dates; amounts as numbers in euros; texts for info buttons as plain Dutch strings.
- [x] **Step 4:** Run tests. Expected: PASS.
- [x] **Step 5:** After owner go-ahead, commit `feat(api): add register resources`.

### Task 5: Bring the DMN into the repository and add `aanbevolen`

**Files:**

- Create: `dmn/bereken_isolatie_opties.dmn`, `dmn/README.md`, `scripts/deploy-dmn-local.sh`

- [x] **Step 1:** Ask the owner to save the deployed source:
      `curl -s https://operaton.open-regels.nl/engine-rest/decision-definition/key/bereken_isolatie_opties/xml`
      returns JSON with `dmnXml`. Write that string, unescaped, to `dmn/bereken_isolatie_opties.dmn`.
      Commit it unchanged first, so the patch is a reviewable diff. Note the deployed version
      and id in `dmn/README.md`.
- [x] **Step 2:** After owner go-ahead, commit `chore(dmn): add bereken_isolatie_opties as deployed (version 21)`.
- [x] **Step 3:** Add an output column `aanbevolen` (label `Aanbevolen`, `typeRef="boolean"`) to the
      decision table. Every rule gets a value: `true` for the rule with the recommendation text
      (target R 6.0), `false` for the others. Do not change the decision key, inputs or other
      outputs. Keep FEEL as Operaton accepts it (for example `not(x)`, not `not x`).
- [x] **Step 4:** `scripts/deploy-dmn-local.sh` posts the file to
      `http://localhost:8081/engine-rest/deployment/create` as multipart form data
      (`deployment-name=lvg-dmn`, `deploy-changed-only=true`, the file) with the local login from
      `OPERATON_USER` / `OPERATON_PASSWORD` (default `demo`). It refuses any other host.
- [x] **Step 5:** Owner check: run the script against local Operaton, then evaluate the decision for
      target 6.0 and 4.0 with the inputs from `src/services/insulationParams.js`. Expected:
      `aanbevolen` is `true` for 6.0 and `false` for 4.0; all other outputs are unchanged from
      the call before the patch.
      Result on 19 November 2026: local version 2; `aanbevolen` is `true` for 6.0 and `false` for 4.0; no other output changed.
      On the same day the owner deployed it to `operaton.open-regels.nl` as version 22; its XML matches the file and it gives the same results without a login.
- [x] **Step 6:** `dmn/README.md` describes the decision, its inputs and outputs, the deploy script,
      and that `operaton.open-regels.nl` still runs version 21 without `aanbevolen` until the
      owner deploys it there.
- [x] **Step 7:** After owner go-ahead, commit `feat(dmn): add the aanbevolen output`.

### Task 6: Operaton and the Dakisolatie resource

**Files:**

- Create: `api/src/operaton/client.js`, `api/src/operaton/client.test.js`, `api/src/operaton/parameters.js`, `api/src/resources/dakisolatie.js`, `api/src/resources/dakisolatie.test.js`
- Source to move: `src/services/operatonService.js`, `src/services/operatonService.test.js`, `src/services/insulationParams.js` (deleted in Task 19)

**Interfaces:**

- Produces: `evaluateIsolatie(params, { baseUrl, user, password, fetch })`; `buildIsolatieParams(dak)`; `TARGET_R_VALUES`; handler `getDakisolatie`.

**Note, 19 November 2026:** `parameters.js` also exports `operatonConfig(env)`. The demo login is the default only for the local engine; another engine gets no login unless one is set, and an empty `OPERATON_USER` means none. A property without building data answers 404 on `getDakisolatie`. Checked against both the local and the public Operaton: identical results, R 6.0 recommended.

- [x] **Step 1:** Move the existing Operaton tests to `client.test.js`, adapted: the URL is built from `baseUrl`; with `user` and `password` set the request has a Basic `Authorization` header, without them it has none; payload and types are unchanged; a non-OK response throws.
- [x] **Step 2: Write failing tests** for `getDakisolatie`: four options; `aanbevolen` taken from the DMN output per option, and all `false` when the DMN result has no `aanbevolen` output (version 21), with no fallback rule in the API; the roof area sent to Operaton is `dak.oppervlakte_m2`, not floor area; `kostenPerM2Eur` rounded to whole euros; amounts rounded to whole euros and payback to one decimal; `uitgangspunten` lists λ, material price and labour price; actions `deel-met-aannemer` and `meer-over-subsidie`. With `fetch` rejecting: status 200, `advies.status: 'niet-beschikbaar'`, a `burgerActie`, and no `deel-met-aannemer` action. Each case calls `expectValidResponse`.
- [x] **Step 3:** Run tests. Expected: FAIL.
- [x] **Step 4:** Implement. Configuration comes from `process.env.OPERATON_BASE_URL`, `OPERATON_USER`, `OPERATON_PASSWORD`. A timeout of 10 seconds per call. The four calls run in parallel, as today.
- [x] **Step 5:** Run tests. Expected: PASS.
- [x] **Step 6:** After owner go-ahead, commit `feat(api): move the roof insulation decision to the API`.

### Task 7: Contractors and consent

**Files:**

- Create: `api/src/resources/aannemers.js`, `api/src/resources/toestemmingen.js`, both with tests

**Interfaces:**

- Produces: `getAannemers`, `createToestemming`, `getToestemming`.

**Note, 19 November 2026:** the contract said required data sets were shared even when left out of the request; it now says the request must contain them, matching this task's 400. Contractors and consent are only offered for a property with building data, like Dakisolatie (404 otherwise). An unknown data set or a duration that is not offered also gives 400, and a consent is visible only to the simulated citizen who gave it.

- [x] **Step 1: Write failing tests:** contractors come without ratings; each response lists the four data sets from the spec with `verplicht` and default `aan`, and durations 7, 14, 30 with default 14; `createToestemming` rejects a missing contractor (400, `burgerActie: 'Kies een aannemer.'`) and an attempt to switch off a required set (400); on success it returns 201 with a kenmerk `TS-YYYY-MMDD-NNNN`, `geldigTot` computed by the API, and a `Location` header; `getToestemming` returns it; an unknown kenmerk gives 404.
- [x] **Step 2:** Run tests. Expected: FAIL.
- [x] **Step 3:** Implement with an in-memory store, cleared when the process restarts.
- [x] **Step 4:** Run tests. Expected: PASS.
- [x] **Step 5:** After owner go-ahead, commit `feat(api): add contractors and mocked consent`.

### Task 8: Azure Functions adapters and local development

**Files:**

- Create: `api/src/functions/lvg.js`, `vite/lvgApiPlugin.js`
- Modify: `vite.config.js`, `public/staticwebapp.config.json`, `README.md` (local setup)

**Note, 19 November 2026:** the plugin loads the API with Node's own `import()`, not Vite's module loader, which cannot run the API's CommonJS dependencies; so API changes need a dev server restart. It does not apply under Vitest. The API reads its settings from `request.env` when a host passes them (the plugin), else from `process.env` (Azure). Removing the proxy stops the old page's calculation on `localhost:5173` until Part 3; deployed sites are unaffected. Both adapters have tests.

**Deviation agreed with the owner on 19 November 2026:** `Accept-Language` is negotiated as in HTTP instead of matched exactly. The API accepts a request when Dutch is acceptable anywhere in the list (`nl`, `nl-NL` or `*`, with q above 0) and answers 406 only when Dutch is not acceptable at all. Found in the Step 5 check: a browser sends its own list, such as `nl-NL,nl;q=0.9,en;q=0.8`, which the exact match refused. Responses stay Dutch with `Content-Language: nl`; the contract's parameter description says so.

- [x] **Step 1:** In `api/src/functions/lvg.js`, register one HTTP function with route `v1/{*path}`, anonymous auth level, all methods used, that converts the Azure request to the core `request`, calls `handle`, and returns the result.
- [x] **Step 2:** In `vite/lvgApiPlugin.js`, a dev-only plugin (`apply: 'serve'`) that mounts the same `handle` on `/api/` using Connect middleware. It reads `OPERATON_*` and `LVG_SCENARIOS` from `loadEnv(mode, cwd, ['OPERATON_', 'LVG_'])`, defaults to `http://localhost:8081/engine-rest`, `demo`/`demo` and `LVG_SCENARIOS=on`, and passes them to the core as configuration, never to the client.
- [x] **Step 3:** In `vite.config.js`, remove the `/api/engine-rest/...` proxy and add the plugin.
- [x] **Step 4:** In `staticwebapp.config.json`, add `"platform": { "apiRuntime": "node:22" }` and exclude `/api/*` from `navigationFallback`.
- [x] **Step 5:** Owner check: with local Operaton running, the owner runs `npm ci --prefix api` and `npm run dev`, then opens `http://localhost:5173/api/v1/woningen/w-7f3a/dakisolatie`. Expected: JSON with four options.
      Result on 19 November 2026: four options from the local Operaton, R 6 recommended.
- [x] **Step 6:** After owner go-ahead, commit `feat(api): add Azure Functions adapter and local dev plugin`.

### Task 9: CI and hooks

**Files:**

- Modify: `.github/workflows/azure-lvg-acc.yml`, `.github/workflows/azure-lvg-stable.yml`, `.husky/pre-push`, `package.json` (scripts), `SECURITY-PIPELINE.md`, `scripts/check-deps.sh` (also check `api/`)

**Deviation agreed with the owner on 19 November 2026:** `check-bundle` is phased. Until Task 19 it fails on `localhost:8081` and `demo:demo` only, because the old page in `src/` still calls `operaton.open-regels.nl` from the browser and the full check would fail every deployment. Task 19 adds `operaton.open-regels.nl`.

**Note, 19 November 2026:** `api/package.json` gained `postinstall`, which writes the install marker `scripts/check-deps.sh` compares, so `deps:check` (and `npm run dev`) also reports a stale `api/` install. The daily dependency audit and `audit:signatures` still read the root lockfile only; `SECURITY-PIPELINE.md` records that.

**Deviation agreed with the owner on 19 November 2026:** the API is installed, contract-checked and tested on Node 22 (`22.23.4`, as in `ronl-business-api`), which the managed functions run. To keep the front-end on the Node in `.nvmrc`, the API steps run after the build and bundle check, just before the prune and deploy, instead of right after the root `npm ci`.

- [x] **Step 1:** Root scripts: `test:api` (`npm test --prefix api`), `lint:contract` (`npm run lint:contract --prefix api`), `check-bundle` (a script that fails if `dist/` contains `localhost:8081`, `demo:demo` or `operaton.open-regels.nl`).
- [x] **Step 2:** In both workflows, after the root `npm ci`: `npm ci --prefix api`, `npm run lint:contract`, `npm run test:api`. After the build: `npm run check-bundle`. Before deploy: `npm prune --omit=dev --prefix api`. Deploy with `api_location: 'api'` and `skip_api_build: true`.
- [x] **Step 3:** The owner sets the app settings `OPERATON_BASE_URL` on both Static Web Apps, and `LVG_SCENARIOS=on` on the acceptance app only (previews inherit it).
      Done on 19 November 2026: both apps have `OPERATON_BASE_URL`, the acceptance app also `LVG_SCENARIOS=on`; Azure copies settings to preview environments.
- [x] **Step 4:** Pre-push hook: add `npm run test:api` and `npm run lint:contract` after `npm test`.
- [x] **Step 5:** `SECURITY-PIPELINE.md`: the API's own lockfile, the vendored ADR ruleset and the bundle check.
- [x] **Step 6:** After owner go-ahead, commit `ci: build, test and deploy the LVG API`.

### Task 10: Ship Part 1

- [x] **Step 1:** Push and open a pull request into `acc`. On the preview, the owner opens `/api/v1/openapi.json`, `/api/v1/woningen` and `/api/v1/woningen/w-7f3a/dakisolatie`. Expected: valid JSON, the dakisolatie options calculated by `operaton.open-regels.nl`. The existing page still works.
      Found on the first preview, 19 November 2026: every `/api` address answered 404. `main` in `api/package.json` was the glob `src/functions/*.js`, which also matches `lvg.test.js`; after `npm prune --omit=dev` that file cannot load (`vitest` is gone), and a function app whose entry point fails to load registers no functions. `main` now names `src/functions/lvg.js` only.
      The Part 1 review found two more, fixed on the same branch: the Vite plugin no longer sets the demo login itself, so `operatonConfig` alone decides and a remote `OPERATON_BASE_URL` gets no login; and the Operaton client rejects an empty decision result or one without the amounts, so the advice is reported as unavailable instead of as zero amounts.
- [x] **Step 2:** After the owner merges, promote `acc` to `main` by pull request when the owner says so.
      Done on 19 November 2026: Part 1 is live on `acc.lvg.open-regels.nl` and `lvg.open-regels.nl`.

---

## Part 1b: API changes for iteration 2

Added on 19 November 2026 after Logius's code and authentication conditions of 11 November
2026 (spec, "Decisions made on 19 November 2026", Iteration 2). Contract first, then the API.
Closes #35.

Task numbers inside Parts 0 and 1 are kept as written in iteration 1. Where they point
forward: the old page is now removed in Task 26 (was Task 19), and `operaton.open-regels.nl` is
added to `check-bundle` in Task 19, when the old page leaves the bundle.

Branch: `feat/api-iteration-2` from `acc`.

### Task 11: Contract: version policy, examples and status-bound advice

**Files:**

- Modify: `api/openapi.yaml`, `api/src/core/contract.js` (only if `API_VERSION` is not read from the contract already)
- Create: `api/README.md`, `api/CHANGELOG.md`, `api/test/examples.test.js`

**Interfaces:**

- Produces: an example under every response's media type (`examples.<name>.value`) in `api/openapi.yaml`; `Advies` as `oneOf` on `status`; `getOpenapi` without a 406 response; `info.version: 1.1.0`.

- [x] **Step 1: Write the failing test** `api/test/examples.test.js`: for every operation and every response with content, at least one example exists, and each example validates against that response's schema with the same ajv set-up as `api/test/contract.js` (reuse its exports; add an export for the schema lookup if needed). A second test builds an `Advies` with `status: 'berekend'` and no `opties`, and one with `status: 'niet-beschikbaar'` and no `melding`, and expects both to fail validation.
- [x] **Step 2:** Run `npm run test:api`. Expected: FAIL (no examples; `Advies` accepts both broken objects).
- [x] **Step 3:** In `api/openapi.yaml`:
  - Split `Advies` into `AdviesBerekend` (required `status` with enum `[berekend]`, `berekendOp`, `opties`, `uitgangspunten`) and `AdviesNietBeschikbaar` (required `status` with enum `[niet-beschikbaar]`, `melding`), and make `Advies` a `oneOf` of the two with a `discriminator` on `status`.
  - Add examples for every response. Take the bodies from the handlers' real output for scenario `drie-woningen` (property `w-7f3a` for the property resources), the Operaton-unavailable case for `getDakisolatie`, and one example per problem response. Keep `{…}` placeholders as the handlers return them.
  - Remove `406` from `getOpenapi`, and say in its description that the contract is readable in any language.
  - Add a "Versiebeleid" section to `info.description` with the policy from the spec, section "Version policy".
  - Set `info.version` to `1.1.0`.
- [x] **Step 4:** Write `api/README.md`: what the API is, how to run and test it (pointing to `docs/runbook.md`), the version policy (as in the spec), and where the examples live. Write `api/CHANGELOG.md` with `1.0.0` (19 November 2026, first version) and `1.1.0` (this part: examples, `Advies` bound to status, contract readable in any language, the #35 fixes).
- [x] **Step 5:** Run `npm run test:api` and `npm run lint:contract`. Expected: PASS; the linter shows no errors (the known `servers-use-https` warning stays). If a handler's response no longer validates, fix the handler, not the schema, unless the spec says otherwise.
      Notes, 19 November 2026: the consent request body has an example as well (the spec asks for example requests too). `getOpenapi` no longer lists the `Accept-Language` parameter, since it ignores it. The 500 and 503 examples are written by hand: no handler returns 503, and the 500 body is the router's fixed answer. The `getOpenapi` example is a shortened contract without `servers`, because the ADR linter applies `servers-use-https` to it. The two 406 tests in `src/core/http.test.js` now use `/woningen`, as the contract no longer declares 406 for `getOpenapi`; Task 12 makes the handler match.
- [x] **Step 6:** After owner go-ahead, commit `feat(api): add version policy, examples and status-bound advice to the contract`.

### Task 12: Request handling fixes from #35

**Files:**

- Modify: `api/src/core/router.js`, `api/src/core/router.test.js`, `api/src/resources/toestemmingen.js`, `api/src/resources/toestemmingen.test.js`

- [x] **Step 1: Write failing tests:**
  - `POST /api/v1/woningen/w-7f3a/toestemmingen` with body `null` (string `'null'` and the value `null`) answers 400 `Aanvraag niet leesbaar`, not 500. The same for a JSON array and a JSON string.
  - `GET /api/v1/woningen/%E0` answers 404 problem+json with the not-found `burgerActie`, not 500.
  - `Accept-Language: nl;q=0, *` answers 406; `Accept-Language: nl-NL;q=0, *` answers 406; `Accept-Language: *;q=0.5` is accepted; `Accept-Language: en-US,en;q=0.9` still answers 406 on `/woningen`.
  - `GET /api/v1/openapi.json` with `Accept-Language: en-US,en;q=0.9` answers 200 with the contract.
- [x] **Step 2:** Run `npm run test:api`. Expected: FAIL on each.
- [x] **Step 3:** Implement:
  - `leesAanvraag` accepts only a plain object; anything else throws the existing 400.
  - The router catches `URIError` from `decodeURIComponent` and answers the route's 404.
  - `acceptsDutch` follows RFC 9110: an explicit `nl` or `nl-*` range with `q=0` makes Dutch unacceptable before `*` is considered; otherwise Dutch is acceptable when `nl`, `nl-*` or `*` has q above 0.
  - `getOpenapi` skips language negotiation.
- [x] **Step 4:** Run `npm run test:api` and `npm run lint:contract`. Expected: PASS.
      Notes, 19 November 2026: the existing negotiation tests in `src/core/http.test.js` moved from `/openapi.json` to `/woningen`, because the contract is now served in any language. A malformed path answers the router's own 404 (`Niet gevonden`, `Ga naar de pagina Wonen in MijnOverheid.`), which every route declares. A consent request without a body now also answers 400 `Aanvraag niet leesbaar`.
- [x] **Step 5:** After owner go-ahead, commit `fix(api): reject unreadable bodies and paths, and negotiate language per RFC 9110`.

### Task 13: Operation and privacy fixes from #35

**Files:**

- Modify: `api/src/resources/toestemmingen.js`, `api/src/operaton/parameters.js`, `api/src/resources/woningen.js`, `api/src/resources/dakisolatie.js`, `api/src/core/router.js`, their tests, `api/README.md`, `SECURITY-PIPELINE.md` ("The LVG API")

- [x] **Step 1: Write failing tests:**
  - The consent store keeps consents of today and the previous day only; a consent from two days ago gives 404. Use an injectable clock (`vandaag` already exists in `shared.js`; make it overridable for tests).
  - Without `request.env` and without `process.env.OPERATON_BASE_URL`, `getDakisolatie` reports the advice as unavailable without calling `localhost:8081`, and logs once `[lvg-api] OPERATON_BASE_URL is not set`. With `request.env` (a development host), the local default still applies.
  - When a source or Operaton throws an error whose message contains a URL, the logged line contains only the error name (`TypeError`, `Error`), not the message. Spy on `console.error`.
- [x] **Step 2:** Run `npm run test:api`. Expected: FAIL.
- [x] **Step 3:** Implement. Document in `api/README.md` that consent numbering is per instance and per day, and is a mock property: two instances can hand out the same reference. In `SECURITY-PIPELINE.md`, note that the API logs error names only.
- [x] **Step 4:** Run `npm run test:api`. Expected: PASS.
      Notes, 19 November 2026: the clock is Vitest's fake `Date` (`vi.setSystemTime`), which `vandaag()` already follows, so no override was added to `shared.js`. `operatonConfig(env, { lokaalStandaard })` returns null without `OPERATON_BASE_URL` when the host passes no `request.env`. Errors are logged through `errorName()` in `src/core/http.js`. `docs/runbook.md` now says that the SWA CLI check needs `OPERATON_BASE_URL` in the shell.
- [x] **Step 5:** After owner go-ahead, commit `fix(api): cap the consent store, require the Operaton setting on Azure, and log error names only`.

### Task 14: Ship Part 1b

- [x] **Step 1:** Run `npm run lint`, `npm test`, `npm run test:api`, `npm run lint:contract`, `npm run check-format`. Expected: all pass.
- [x] **Step 2:** Push and ask the owner to open a pull request into `acc` with `Closes #35` in the description. On the preview, the owner opens `/api/v1/openapi.json` (now `1.1.0`, with examples) and `/api/v1/woningen/w-7f3a/dakisolatie`. Expected: valid JSON; the `API-Version` header says `1.1.0`.
      Done on 19 November 2026 as #39; the build session opened it (the owner returned that to build sessions, see `CLAUDE.md`). A review of the branch found no critical issues; its minor fixes are on the branch, the rest is #40.
      After #39 merged: the review fixes moved to `fix/api-review-and-mock`, with one addition. The Rotterdam property was a real one, so the mock (API and old page), its tests, the contract examples, the spec and the runbook now use Voorbeeldlaan 73 B, 3000 SS Rotterdam, BAG id `0599019999999999`, parcel `Rotterdam Z 99999` and WOZ number `059999999999` (owner decision, #40). The G&B design PDFs for the WOZ page still show the real address.
- [x] **Step 3:** After the owner merges, promote `acc` to `main` by pull request when the owner says so.

---

## Part 2: Pages on LUX, in TypeScript

Branch: `feat/wonen-pages` from `acc`.

### Task 15: Stack switch

**Files:**

- Create: `tsconfig.json`, `src/vite-env.d.ts`, `src/styles/global.scss`
- Modify: `package.json`, `package-lock.json`, `eslint.config.mjs`, `vite.config.js`, `index.html` (`lang="nl"`), `.husky/pre-push`, `.github/workflows/azure-lvg-acc.yml`, `.github/workflows/azure-lvg-stable.yml`, `lint-staged` in `package.json` (add `ts,tsx,scss`)
- Delete: `tailwind.config.js`, `postcss.config.js`

- [x] **Step 1:** Ask the owner to stop the dev server. Install `react-router@7`, `@lux-design-system/components-react`, `@lux-design-system/design-tokens`, `@lux-design-system/font`, `zod`; dev dependencies `typescript`, `typescript-eslint`, `sass`, `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `axe-core`, `yaml`. Uninstall `tailwindcss`, `autoprefixer`, `postcss`, `lucide-react`. Then run `npm ls @utrecht/component-library-react` and report the versions LUX pulls in, and any new peer warnings, to the owner before committing.
- [x] **Step 2:** `tsconfig.json`: `strict: true`, `noUncheckedIndexedAccess: true`, `jsx: react-jsx`, `moduleResolution: bundler`, `noEmit: true`, `types: ["vite/client"]`, `include: ["src/**/*.ts", "src/**/*.tsx", "e2e/**/*.ts"]`. The old `.jsx` files stay outside `include` until Part 3 removes them. Add the root script `typecheck` (`tsc --noEmit`).
- [x] **Step 3:** ESLint: add `typescript-eslint`'s recommended type-checked config for `src/**/*.{ts,tsx}` and `e2e/**/*.ts`; change the `lint` script to `eslint . --max-warnings 0`; forbid imports from `src/frame/` in `src/pages/**`, `src/features/**` and `src/components/**`, with `no-restricted-imports`, and forbid the global `fetch` outside `src/api/**` with `no-restricted-globals`.
- [x] **Step 4:** `src/styles/global.scss` imports `@lux-design-system/font` and the LUX token CSS, and nothing else. It is imported once, from the new entry in Task 17; until then `src/main.jsx` keeps rendering the old page, which will look unstyled. That is expected.
- [x] **Step 5:** Pre-push hook and both workflows: add `npm run typecheck` after `npm run lint`.
- [x] **Step 6:** Run `npm run lint`, `npm run typecheck`, `npm test`. Expected: pass.
      Deviations agreed with the owner, 19 November 2026: `typescript` is pinned to `~6.0.3`, because `typescript-eslint` 8.72 supports `typescript <6.1.0` and the newest version within the cooldown is 7.0. `@testing-library/dom@^10`, `@types/react@^18` and `@types/react-dom@^18` are added: the first two are peers of `@testing-library/react`, and strict TypeScript needs the React types. `lucide-react` stays installed until Task 26, which deletes the last files that import it; removing it here would break the build and the dev server until Task 17.
      Notes: LUX pulls in `@utrecht/component-library-react` 7.1.0 and `@utrecht/component-library-css` 6.1.0, on React 18.3.1; no unmet peers. `sass` brings the optional `@parcel/watcher`, whose install script npm skipped (not in `allowScripts`), noted in `SECURITY-PIPELINE.md`. `global.scss` imports the light MijnOverheid token set (`dist/mijnoverheid/light/lg.css`), as the designs are light only. The `fetch` and frame-import rules apply to the new TypeScript code; the old `.jsx` page still fetches until Task 26.
      Added with the owner (from the #37 check): `src/features/` and `src/components/` may not import values from `src/api/` (`@typescript-eslint/no-restricted-imports`, type imports allowed), so UI components cannot call the API; the frame rule uses the same mechanism.
- [x] **Step 7:** After owner go-ahead, commit `build: switch to TypeScript, LUX, SCSS modules and React Router`.

### Task 16: API client and response schemas

**Files:**

- Create: `src/api/schemas.ts`, `src/api/schemas.test.ts`, `src/api/client.ts`, `src/api/client.test.ts`, `src/api/wonen.ts`, `src/api/acties.ts`, `src/api/acties.test.ts`, `src/lib/format.ts`, `src/lib/format.test.ts`, `src/test/contractExamples.ts`

**Interfaces:**

- Produces: zod schemas and inferred types for every response in `api/openapi.yaml` (`Wonen`, `WoningenOverzicht`, `Woning`, `Kadaster`, `Woz`, `Energielabel`, `Dakisolatie`, `AannemersOverzicht`, `Toestemming`, `Probleem`); `apiGet<T>(path, schema)`, `apiPost<T>(path, body, schema)` that send `Accept-Language: nl` and `X-LVG-Scenario` (from `sessionStorage`, default `drie-woningen`), abort after 15 seconds, and throw `ApiError { status, title, detail?, burgerActie }`; one function per operation in `wonen.ts`; `routeVoorActie(actie, context) → { naar: string } | { extern: string } | null` in `acties.ts`; `formatEuro`, `formatDatum`, `formatGetal`; `contractExamples(operationId, status)` for tests, which reads `api/openapi.yaml` with `yaml`.

- [x] **Step 1: Write failing tests:**
  - `schemas.test.ts`: every 2xx example in the contract parses with its schema; removing a required field from each makes it fail; an `Advies` with `status: 'berekend'` and no `opties` fails.
  - `client.test.ts` (with a stubbed `fetch`): headers sent; a problem+json response becomes `ApiError` with its `burgerActie`; a body that fails its schema becomes `ApiError` with `burgerActie: 'Probeer het later opnieuw.'`; a network failure becomes `ApiError` with `burgerActie: 'Controleer uw internetverbinding en probeer het opnieuw.'`; after 15 seconds (fake timers) the request is aborted with `burgerActie: 'Probeer het later opnieuw.'`.
  - `acties.test.ts`: `bekijk-dakisolatie` maps to `/nl/wonen/koopwoningen/w-7f3a/energielabel/dakisolatie`; `deel-met-aannemer` to `…/dakisolatie/aannemer`; an absolute `https` href becomes external; an unknown type gives `null`.
  - `format.test.ts`: `4080` → `€ 4.080`; `'2025-01-01'` → `1 januari 2025`; `2.8` → `2,8`.
- [x] **Step 2:** Run `npm test`. Expected: FAIL.
- [x] **Step 3:** Implement. Mirror the contract's required fields and enums exactly; use `z.discriminatedUnion('status', …)` for `Advies`. `acties.ts` holds only the type-to-route table; it decides nothing about whether an action is offered.
- [x] **Step 4:** Run `npm test` and `npm run typecheck`. Expected: PASS.
      Notes, 19 November 2026: the spec names no route for placeholder links, so `acties.ts` exports `NIET_BESCHIKBAAR_PAD = '/nl/wonen/nog-niet-beschikbaar'`, which Task 17 routes to `NietBeschikbaarPage`. The scenario is kept under the `sessionStorage` key `lvg-scenario` (`SCENARIO_SLEUTEL` in `client.ts`), which Task 18 writes. `contractExamples.ts` reads the contract with Vite's `?raw` import, so no `@types/node` is needed; it also exports `contractExample()` for the first example. The client's error titles (`Geen verbinding`, `Geen antwoord`, `Onverwacht antwoord`, `Er ging iets mis`) are not in the spec; the `burgerActie` texts are. `formatEuro` shows cents only when an amount has them (`trailingZeroDisplay: 'stripIfInteger'`), so it never rounds.
- [x] **Step 5:** After owner go-ahead, commit `feat: add the validated API client`.

### Task 17: Router, layers and shared UI components

**Files:**

- Create: `src/main.tsx`, `src/routes.tsx`, `src/components/` (`ContentCard`, `DataList`, `Breadcrumb`, `PageTitle`, `InfoToggle`, `EnergielabelSchaal`, `ContactCard`, `FaqCard`, `Tabel`, `LoadState`, `ErrorState`, `icons/`), each with a `.module.scss` and a `.test.tsx`; `src/test/axe.ts`; `src/pages/NietGevondenPage.tsx`, `src/pages/NietBeschikbaarPage.tsx`; `src/lib/buildInfo.ts`, `src/lib/siteInfo.ts` (from the `.js` files, with their tests)
- Modify: `index.html` (entry `src/main.tsx`), `vite.config.js` (import of `siteInfo`)
- Delete: `src/main.jsx`, `src/App.jsx`, `src/index.css`, `src/lib/buildInfo.js`, `src/lib/siteInfo.js` and their `.test.js` files

**Interfaces:**

- Consumes: Task 16.
- Produces: `expectNoAxeViolations(container)` in `src/test/axe.ts`; the route table from the spec with loaders calling `src/api/wonen.ts` and an `errorElement` that renders `ErrorState` (or `NietGevondenPage` for 404); basename from `import.meta.env.VITE_BASE_PATH ?? '/'`; `/` redirects to `/nl/wonen`. Routes for later tasks render `NietBeschikbaarPage` for now.

- [x] **Step 1: Write failing tests** per component: renders from props only (no fetch: `fetch` is stubbed to throw), takes all text as props, and has no axe violations. `EnergielabelSchaal` renders seven blocks, `aria-hidden`, with visually hidden `Energielabel C` for `{ klasse: 'C', naam: 'C' }` and `Energielabel A++` for `{ klasse: 'A', naam: 'A++' }`. `PageTitle` renders the breadcrumb and the back link, sets `document.title` to `[titel] - MijnOverheid`, and moves focus to the H1. `InfoToggle` toggles `aria-expanded` and shows its text. `Tabel` renders a `caption`.
- [x] **Step 2:** Run `npm test`. Expected: FAIL.
- [x] **Step 3:** Implement on LUX components where the spec's shared-patterns table names one, local components otherwise, styled with SCSS modules and `--lux-*` tokens only. No `style` attributes in markup. Breakpoint: 768 px for breadcrumb versus back link.
- [x] **Step 4:** Run `npm test`, `npm run typecheck`, `npm run lint`. Expected: PASS.
      Deviation agreed with the owner, 19 November 2026: the LUX React components inject their CSS at run time as `<style>` elements, which the strict CSP blocks, and LUX publishes no CSS package. `vite/luxCssPlugin.js` (with `vite/luxCssPlugin.test.js`, run against the installed LUX module) extracts that CSS into a stylesheet during the build and removes the injection; the build fails if LUX stops injecting. The built bundle has no `styleInject` and creates no `<style>` element. Recorded in the spec ("Privacy and security") and on #37.
      Notes: the H1 in `PageTitle` (and the card headings) are native elements with LUX's `utrecht-heading-*` class, because `LuxHeading` does not forward the ref that moving focus needs. `tsconfig.json` maps `@lux-design-system/components-react` to its `dist/src/index.d.ts`, as its package exports name no types. Added beyond the plan's list: `LinkNaar` (a LUX link with router navigation), `Koppeling` with the `Doel` type (components get a resolved target, since they may not import values from `src/api/`), `src/pages/RouteFout.tsx` (the `errorElement`), `src/pages/Hoofdinhoud.tsx` (the content column), `src/pages/paginaKader.ts`, `src/test/setup.ts` (jest-dom and cleanup, in `vite.config.js`), `src/test/render.tsx` and `src/routes.test.tsx`. The component tests are one file, `src/components/componenten.test.tsx`, with a `describe` per component. Copy not in the spec: "Deze woning bestaat niet, of staat niet op uw naam." and "Naar Koopwoningen" on the property 404, and "Naar Wonen" as the link back on "Nog niet beschikbaar". The breadcrumb's Home step points to "Nog niet beschikbaar", as MijnOverheid's home is outside these pages.
      Decided with the owner: `@lux-design-system/font` ships no font files (the Rijksoverheid fonts are copyrighted and not published), so `src/styles/global.scss` imports the tokens only, a change to Task 15 Step 4. The pages fall back to Arial through the token font stack until #43 provides the font.
- [x] **Step 5:** After owner go-ahead, commit `feat: add the router and shared UI components on LUX`.

### Task 18: Stand-in frame and scenario switch

**Files:**

- Create: `src/frame/StandInFrame.tsx`, `src/frame/ScenarioSwitch.tsx`, `src/frame/BuildLine.tsx`, `src/frame/*.module.scss`, `src/frame/StandInFrame.test.tsx`
- Modify: `src/main.tsx`
- Delete: `src/components/Footer.jsx` (its content moves to `BuildLine`)

- [x] **Step 1: Write failing tests:** the band text `Nagebootst MijnOverheid-kader. Geen onderdeel van de oplevering.` is shown; `?kader=uit` renders only the content; changing the scenario writes `sessionStorage` in the change handler and revalidates the router; nothing reads `sessionStorage` during render (spy on `Storage.prototype.getItem` during the first render); the build line shows `local build` without build variables; no axe violations.
- [x] **Step 2:** Run `npm test`. Expected: FAIL.
- [x] **Step 3:** Implement as the spec describes. Header and side-menu items other than Wonen are inert text, not links.
- [x] **Step 4:** Run `npm test`. Expected: PASS.
      Notes, 19 November 2026: the frame is a layout route (`src/frame/kaderRoute.tsx`) whose loader reads the scenario through `gekozenScenario()` in the API client; the switch's change handler writes `sessionStorage` and revalidates, which reruns that loader and every content loader. So no component reads storage while rendering; the test creates the router first, because `createMemoryRouter` reads React Router's own `remix-router-transitions` key. `main.tsx` leaves the frame out when the build sets `VITE_FRAME=off` (checked: the band text is absent from that bundle). `?kader=uit` hides the frame on the page that carries it; the next navigation shows it again. The band is an `aside` labelled "Testomgeving", so axe finds all content in landmarks. The citizen's name and the four footer columns are `{…}` placeholders: the spec names neither, and the design PDFs' text cannot be extracted (embedded fonts with custom encodings). `src/components/Footer.jsx` is removed; its build line is `BuildLine` in the band.
- [x] **Step 5:** After owner go-ahead, commit `feat: add the stand-in MijnOverheid frame and scenario switch`.

### Task 19: Strict CSP, full bundle check and a preview server with the API

**Files:**

- Modify: `public/staticwebapp.config.json`, `scripts/check-bundle.mjs`, `vite/lvgApiPlugin.js`, `vite/lvgApiPlugin.test.js`, `vite.config.js`
- Create: `vite/swaHeadersPlugin.js`, `vite/swaHeadersPlugin.test.js`

- [x] **Step 1: Write failing tests:** `swaHeadersPlugin` adds every `globalHeaders` entry of `public/staticwebapp.config.json` to preview responses, and nothing to dev-server responses; `lvgApiPlugin` also serves `/api/` in `vite preview` with the same settings as in `vite dev`.
- [x] **Step 2:** Run `npm test`. Expected: FAIL.
- [x] **Step 3:** Add `globalHeaders` to `staticwebapp.config.json` with the `Content-Security-Policy` from the spec ("Privacy and security"), plus `X-Content-Type-Options: nosniff` and `Referrer-Policy: same-origin`. Implement `swaHeadersPlugin` (`configurePreviewServer`) and the preview hook in `lvgApiPlugin`. Add `operaton.open-regels.nl` to `FORBIDDEN` in `check-bundle.mjs` and update its header comment: the old page left the bundle in Task 17.
- [x] **Step 4:** Run `npm test`, `npm run build`, `npm run check-bundle`. Expected: PASS.
      Notes, 19 November 2026: the preview-API test calls the mounted middleware with `X-LVG-Scenario: een-woning` and expects `weergave: direct`, so it checks that preview gets the same settings as the dev server (`LVG_SCENARIOS` on). `SECURITY-PIPELINE.md` describes the CSP and the complete bundle check.
      Found at the owner's first preview check: one CSP violation remained. Besides its 82 `styleInject` calls, the LUX module ends with a self-invoking function (built by `vite-plugin-css-injected-by-js`) that appends a `<style>` with LUX's own `lux-*` rules. `luxCssPlugin` now extracts that one too (test RED→GREEN); the bundle creates no `<style>` element. The earlier check had searched the minified bundle for `createElement("style")`, which the minifier writes with backticks. The same check showed React Router's warning that no `HydrateFallback` was provided: the content root and the frame route now render `Gegevens laden…` during the first load.
- [x] **Step 5:** Owner check: `npm run build && npm run preview`, open `http://localhost:4173/nl/wonen`, open the browser console. Expected: the not-yet-built page renders, the stand-in frame shows, no CSP errors.
      Done on 19 November 2026: after the two fixes above, the console shows no CSP error and no `HydrateFallback` warning; links carry the `.utrecht-link` rules from the served `index-….css`.
- [x] **Step 6:** After owner go-ahead, commit `feat: enforce a strict CSP and serve the API in vite preview`.

### Task 20: Playwright walkthroughs in CI

**Files:**

- Create: `playwright.config.ts`, `e2e/support.ts`, `e2e/frame.spec.ts`
- Modify: `package.json` (scripts), `vite.config.js` (exclude `e2e/**` from Vitest), `.github/workflows/azure-lvg-acc.yml`, `.github/workflows/azure-lvg-stable.yml`, `SECURITY-PIPELINE.md`, `.gitignore` (`test-results/`, `playwright-report/`)

**Interfaces:**

- Produces: `test` fixture in `e2e/support.ts` that fails a test on any console message containing `Content Security Policy`, and `expectAccessible(page)` with `@axe-core/playwright` (tags `wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`).

- [x] **Step 1:** Install dev dependencies `@playwright/test` and `@axe-core/playwright`. Root script `test:e2e`: `npm run build && playwright test`. `playwright.config.ts`: Chromium only, `webServer` `npm run preview -- --port 4173 --strictPort` with `LVG_SCENARIOS=on`, `baseURL` `http://localhost:4173`, viewports 1440×900 and 375×812 as two projects.
- [x] **Step 2:** `e2e/frame.spec.ts`: `/nl/wonen` shows the band and the H1, passes axe, and logs no CSP violation; `?kader=uit` hides the band.
- [x] **Step 3:** Both workflows: after `Run API tests` (Node 22 is active, the API is installed), add `npx playwright install --with-deps chromium` and `npx playwright test` (not `npm run test:e2e`: it would rebuild `dist/` without the workflow's build variables, and that `dist/` is what gets deployed) with `OPERATON_BASE_URL=https://operaton.open-regels.nl/engine-rest` and `LVG_SCENARIOS=on`; upload `playwright-report/` as an artifact on failure. Pin the upload action by commit SHA, as the other actions are.
- [x] **Step 4:** `SECURITY-PIPELINE.md`: Playwright downloads its browser from the Playwright CDN in CI; the version follows the lockfile.
      Deviations, 19 November 2026: `@types/node@^24` is added, because `playwright.config.ts` reads `process.env.CI`. So that browser code cannot use Node's types by accident, `e2e/` has its own `tsconfig.json` (Node types, including `../playwright.config.ts`); the root `tsconfig.json` covers `src/` only, and `npm run typecheck` runs `tsc --noEmit && tsc --noEmit -p e2e`. ESLint checks `playwright.config.ts` with the e2e project (`allowDefaultProject`). `actions/upload-artifact` is pinned to v7.0.2 (`cf430e0`).
      Notes: the tree resolved without unmet peers (`@axe-core/playwright` shares `axe-core` 4.14.0 and `playwright-core` 1.64.1). `npm audit` reports 7 moderate, development-only findings through `typescript-eslint` → `minimatch` (GHSA-g3hv-75wg-m249), already present since Task 15; production has none, and the required `audit` check does not run `npm audit`.
- [x] **Step 5:** The owner runs `npm run test:e2e` once locally with local Operaton running. Expected: 2 tests × 2 viewports pass. The builder does not run Playwright (CLAUDE.md, no browser automation).
      Done on 19 November 2026: 4 passed (2 tests × desktop and mobile).
- [x] **Step 6:** After owner go-ahead, commit `test: add Playwright walkthroughs with axe and CSP checks`.

### Task 21: Wonen and Koopwoningen

**Files:**

- Create: `src/pages/WonenPage.tsx`, `src/pages/KoopwoningenPage.tsx`, `src/features/` sections they need, with `.test.tsx` per page; `e2e/koopwoningen.spec.ts`

- [x] **Step 1: Write failing tests** with the contract's examples as loader data: Wonen shows the cards from the response; Koopwoningen with `weergave: 'lijst'` lists three links showing `adresMetPlaats`, the label tile and `[soort], [bouwjaar]`; with `direct` it navigates to the property with `replace: true`; with `leeg` it shows `U heeft geen koopwoning op uw naam staan.`; no axe violations. `e2e/koopwoningen.spec.ts`: per scenario, the expected page, Back after the `een-woning` redirect does not return to the list, axe passes.
- [x] **Step 2–4:** Run `npm test` (FAIL), implement with the copy from spec sections 1 and 2, run `npm test`, `npm run typecheck` (PASS).
      Deviation agreed with the owner, 19 November 2026: spec section 2 puts a FAQ card on Koopwoningen, but the contract had no `veelgesteldeVragen` for the list. It is added, contract first, as an optional field of `WoningenOverzicht` (API 1.2.0, `api/CHANGELOG.md`), with three mock questions in B1 Dutch in `api/src/mock/veelgesteldeVragen.js` (owner's request; not reviewed by G&B), in a separate commit before the pages: `feat(api): answer frequently asked questions on the property list`.
      Notes: the `direct` redirect happens in the list's loader (`koopwoningenLoader` returns `redirect()`), so the list never renders and never enters the history; the test checks that Back from the property returns to Wonen, which is what `replace: true` was for. Added: `LabelTegel` (the small label tile), `features/wonen/WonenKaarten`, `features/koopwoningen/WoningLijst`, `woningPad()` in `paginaKader.ts`, and `bestemmingVoorLink()` in `src/api/acties.ts` for links the API sends (the FAQ's "meer" link). Page tests mount the pages inside `Hoofdinhoud`, as the app does, so axe sees the `<main>` landmark. The walkthrough sets the scenario in `sessionStorage` before loading, as the switch would.
      Found at the owner's check: the list rows took LUX's inline link layout (`.lux-link` is `inline-flex`, `.utrecht-link:any-link` underlines), so the chevron wrapped and the second line was underlined. Rows are now plain router links with their own styling; the address keeps the LUX link colour and underline. White letters failed contrast on labels C to F (2.32, 1.33, 1.76 and 3.22 to 1), so `LabelTegel` and `EnergielabelSchaal` use the dark text colour there.
      Changed with the owner after Task 21's commits, to build the first appearance on one fixed path: the default scenario is `een-woning` in the API (`DEFAULT_SCENARIO`, API 1.2.1, stated in the contract) and in the client (`STANDAARD_SCENARIO`), and the scenario switch is hidden (`TOON_SCENARIO_KEUZE = false`; `kaderRoute(…, { scenarioKeuze: true })` shows it, as its tests do). Tests that relied on the old default without naming it now name their scenario. The walkthroughs set the scenario themselves, so all three stay covered. Recorded in the spec (frame section) and the runbook (Scenarios). Committed as `feat: default to one property and hide the scenario switch`.
- [x] **Step 5:** After owner go-ahead, commit `feat: add the Wonen and Koopwoningen pages`.

### Task 22: Woning, Kadaster, WOZ and Energielabel

Before this task, agreed with the owner on 19 November 2026 so the first deployed version looks
finished: mock content replaces every `{…}` placeholder (spec, "Page designs"). In the API
(`api/src/mock/teksten.js`, `api/src/mock/veelgesteldeVragen.js`, API 1.3.0) this covers the
landing cards, the WOZ explanations, the ISDE link, the Kadaster product links, the contact
websites and every FAQ, and the property summary (`Woning`) gets a `veelgesteldeVragen`, which
the spec's FAQ card on that page needs. The parcel map is a download; the aerial and street
photos are drawn examples (`public/luchtfoto-voorbeeld.svg`, `public/panoramafoto-voorbeeld.svg`).
In the front-end the stand-in frame has a fictional citizen (`J. de Vries`) and footer columns,
and the property list an intro. `api/test/inhoud.test.js` fails on any `{…}` in a response.
Committed as `feat(api): mock content instead of placeholders, and FAQ on the property summary`
and `feat: mock content for the stand-in frame and the property list`.

**Files:**

- Create: `src/pages/WoningPage.tsx`, `KadasterPage.tsx`, `WozPage.tsx`, `EnergielabelPage.tsx`, their features, with tests; `e2e/woning.spec.ts`

- [x] **Step 1: Write failing tests**, per page from the contract's examples: the fields and links of its spec section; a section with `status: 'niet-beschikbaar'` shows `Deze gegevens zijn nu niet beschikbaar.` while others render; the Energielabel page shows the Verduurzamen card only with the `bekijk-dakisolatie` action; placeholder links (`#nog-niet-beschikbaar`) render as links to the "Nog niet beschikbaar" page; no axe violations. `e2e/woning.spec.ts`: from the list to each of the four pages and back by breadcrumb (desktop) and back link (mobile); axe on each.
- [x] **Step 2–4:** Run (FAIL), implement with the copy from spec sections 3 to 6, run `npm test`, `npm run typecheck` (PASS).
      Notes, 19 November 2026: the four pages share `src/pages/paginaOnderdelen.tsx` (the "Bekijk … ›" link from an API action, `ApiLink` for links the API sends, the contact and FAQ cards, `vierkanteMeters`), `kruimelsWoning()` in `paginaKader.ts`, and `src/features/woning/Sectie.tsx` (a headed section, or `Deze gegevens zijn nu niet beschikbaar.`). Page tests use `renderPagina()` in `src/test/render.tsx`. On the detail pages the address is the card's level-2 heading and the sections are level 3. The Kadaster owner text links the word the API names in `meerInformatie`; the photo accordions are open, as in the design. The Energielabel texts follow `objectAanduiding`; the Verduurzamen card appears only with the `bekijk-dakisolatie` action. jest-dom's `toHaveTextContent` normalises the no-break space after `€` in what it reads, so the tests expect an ordinary space. `e2e/woning.spec.ts` goes back by the breadcrumb on desktop and the back link on mobile with one locator, since only one of the two is visible per viewport.
      Found by the owner's walkthrough run: a CSP violation on the Energielabel page. `LuxAlert` renders its icon through `LuxIcon`, which puts a `<style>` element (`svg { fill: currentColor }`) in the page. As a global rule it cannot be extracted (it would fill every SVG), so `src/components/Melding.tsx` renders the same Utrecht/LUX alert markup and classes with a local icon; `ErrorState` and the ISDE info box use it, and `LuxIcon` is no longer in the bundle. `expectNoAxeViolations` now also fails on a `<style>` element, so unit tests catch this (RED on three tests, then GREEN). ESLint ignores `playwright-report/` and `test-results/`, which the walkthroughs create.
      Found at the owner's look at the summary: the "Bekijk … ›" links had the chevron before the text and were not bold. `Koppeling` has a `pijl` option (chevron after the text through LuxLink's `iconPosition="end"`, bold); every such link uses it, on the Wonen cards, the FAQ cards, the summary sections, Verduurzamen and the shared pages.
      Aligned with the Figma prototype (property summary), with the owner, before the commit: (1) the back link no longer shows on desktop (two-class selectors, as LUX's `.lux-link` display won in the dev server); (2) the H1 takes focus without an outline; (3) section headings are bold at body size; (4) data-list labels are regular, small and subdued; (5) the info button is a square "i" at the end of its row (`InfoVierkant`; `InfoToggle` renders button and explanation as siblings, the explanation spanning the value cell); (6) "Bekijk … ›" links are underlined only on hover and start at the value column on desktop (`$label-kolom` in `_mixins.scss`); (7) sections are separated by space, not lines; (8) the summary's label scale is a data-list row, drawn as one continuous bar. Left as is: the Rijksoverheid font (#43), "Gebouwen" (the spec says Koopwoningen), the design's mixed date formats (the long form is used throughout), and the stand-in frame's icons and header details.
      Then, from the owner's comparison of the FAQ card: "Bekijk … ›" links take the brand blue of the card titles (`--lux-color-brand-default`, #007bc7, 4.5:1 on white) through Utrecht's link variables, and the FAQ card's "Bekijk alle veelgestelde vragen" has space above and lines up with the question text (the accordion's own inline padding).
      And: card titles are dark and regular, as in the designs, instead of LUX's blue bold heading (`ContentCard`). The info explanation is a light blue box with rounded corners and a small filled "i", as wide as the whole row (on desktop it reaches back over the label column); the info button turns into a filled square while open and takes the brand blue.
- [x] **Step 5:** After owner go-ahead, commit `feat: add the property, Kadaster, WOZ and energy label pages`.

### Task 23: Ship Part 2

- [x] **Step 1:** Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:api`, `npm run lint:contract`, `npm run check-format`, `npm run build`, `npm run check-bundle`. Expected: all pass. The owner runs `npm run test:e2e`. Expected: pass.
      Done on 19 November 2026; the owner's walkthrough run: 16 passed. Pull request #44.
      The Part 2 review (fresh reviewer) found no critical issues and one important one: with the one-property default, the property page's "Koopwoningen" back link and breadcrumb led to the list, whose loader redirects straight back, so the citizen stayed on the same page with an extra history entry. Agreed with the owner that the API tells the page: every `woning` reference carries `overzicht` (`lijst` or `direct`, API 1.4.0), and with `direct` the pages leave the list out of the breadcrumb and the property page links back to Wonen (unit tests and a walkthrough, RED→GREEN). Fixed from the review's minors, each with a test that failed first: the FAQ and photo accordions get a key per content, so new data renders afresh (LUX's provider keeps its first sections); the Kadaster owner text keeps its link when the word is not in the text; data-list rows without a value are left out; an action without a text gets no button; the map download carries `download`. The other minors are in #45. CI's `audit` failed on the new `actions/upload-artifact` pin, missing from `SECURITY-PIPELINE.md`'s Pinned table; it is registered now.
- [x] **Step 2:** Push and ask the owner to open a pull request into `acc`. CI runs the walkthroughs. On the preview, the owner walks through all three scenarios on desktop and at 375 px, with and without `?kader=uit`, compares each page with its Figma export, and checks the console for CSP errors. Differences go into the iteration log in `docs/runbook.md`.
      From the owner's preview walkthrough, 20 November 2026: the scenario switch is shown again (`TOON_SCENARIO_KEUZE = true`; the default stays one property). The stand-in frame follows the delivered design (`koopwoningen - desktop.pdf`): the hanging logo centred at the top, MijnOverheid on the left (without the design's "English" at the top right, an error in the design according to the owner), the citizen with a person icon and a blue Uitloggen, a blue line under the header; a side menu with icons in groups, Wonen as a light blue pill and a red badge; the design's footer columns with chevrons and external-link icons on dark grey, with a blue line and tab. Frame-only icons are in `src/frame/kaderIconen.tsx`. The property list follows the design: a small bold heading, the address in brand blue without underline, the details in grey, light separators, a small square label tile and a blue chevron. After the owner's check of the switch: a scenario change goes to Koopwoningen (where the scenarios differ) instead of reloading the current page, which on a property page could show the same page under another scenario; the frame's loader reruns on every navigation, so the switch shows the new value. The side menu's items all have one row height (2.5 rem, as Identiteit to Onderwijs in the design, whose other groups vary), with no extra space between the groups. The list's separators use the design's very light grey (`grijs-300`; LUX's subdued border is darker) with a little more space per row. The frame's content area no longer overflows (box-sizing), and Wonen's icon uses LUX's icon slot, aligned with the others. CI's walkthroughs then failed on mobile only (3 tests): clicks landed on other elements. The page was 896 px wide at 375 px: the frame's grid had an implicit auto column, which is at least as wide as its widest child's min-content, and the footer's `repeat(auto-fit, minmax(12rem, 1fr))` with a 70 rem max width counts four columns there. The frame now has one column `minmax(0, 1fr)`. Below 768 px the header also stacks, since in one row it is wider than a phone, and `e2e/frame.spec.ts` checks on four pages, at both sizes, that the page is no wider than the viewport. The preview-API plugin test got a 20 s timeout: alone it takes under a second, but in a full parallel run its cold import of the API once took over 5 s (passed on rerun and alone).

      Done on 20 November 2026: the owner's walkthrough found no remaining differences; CI ran 26 walkthroughs, all passed. #44 merged into `acc`, promoted to `main` in #46. The owner set `LVG_SCENARIOS=on` on the stable Static Web App, so the scenario switch works on the stable release too (the stable API answers `direct`, `lijst` and `leeg` per scenario).

---

### Task 23a: Social cards

An addition by the owner on 20 November 2026, between Part 2 and Part 3 (Part 2b), from the design team's handoff `docs/lvg-social-card-handoff/` (not committed). Link-preview meta tags and a social card per environment, after the RBA tenant cards. Built on `docs/ship-part-2`, which the owner kept for this work, instead of the handoff's `feat/social-card`.

- [x] **Step 1:** Copy `og-image-prod.png` and `og-image-acc.png` (1200×630) into `public/`.
- [x] **Step 2:** Export `FALLBACK_SITE_URL` from `src/lib/siteInfo.ts`.
- [x] **Step 3:** Add `vite/socialMetaPlugin.js` with its tests (per-site card, URL and title; every tag once; twitter equals og; both PNGs 1200×630), and wire it in `vite.config.js`.
- [x] **Step 4:** Add the walkthrough `e2e/social.spec.ts`: either card, served as a PNG.
- [x] **Step 5:** Copy the card source to `docs/social/`; add the link-preview check to the runbook's review checklist and a sentence to the README. Ignore `docs/*-handoff/` in `.gitignore`, so the pre-push format check skips handoff folders.
- [x] **Step 5a:** At the owner's request, the browser tab title in `index.html` (and the favicon's label) becomes `Mijn woning – Wonen in MijnOverheid (prototype)`, the same as the link preview; a test keeps the two equal.
- [x] **Step 5b:** Found by the owner: each page's title (`[Paginatitel] - MijnOverheid`, spec and WCAG 2.4.2) replaced the tab title and dropped the environment marker, so acceptance and local tabs looked like the stable release once a page had loaded. `PageTitle` now uses `getDocumentTitle` in `src/lib/siteInfo.ts`, which adds the same marker (`ACC · Wonen - MijnOverheid`).
- [x] **Step 6:** Run every check, the walkthroughs included, and check `dist/index.html` of a local build. Expected: all pass; every tag, the prod card and the `LOCAL · ` title.
- [x] **Step 7:** After the merge to `acc`, the owner checks `https://acc.lvg.open-regels.nl/` in the LinkedIn Post Inspector (`og-image-acc.png`); after the promotion to `main`, `https://lvg.open-regels.nl/` (`og-image-prod.png`).
      Done: the owner checked both link previews; both are correct (reported 1 December 2026).

---

## Part 3: Roof insulation and consent

Designed with the owner on 1 December 2026 (spec, "Part 3, 1 December 2026", sections 7 and 8,
"DMN"). Order: the decision first (it changes the numbers every later task shows), then the
contract and API, then the pages, then the removal of the old page.

Numbering: Tasks 23b and 23c are inserted before Task 24 so that the task numbers already used
in issues and commits stay valid. Task 23a's Step 7 (link previews) is still open; it is done in
Task 27.

Branch: `feat/dakisolatie` from an up-to-date `acc`. One pull request for the whole part.

No new dependencies are expected. If one turns out to be needed, stop and ask: it needs an entry
in `dependency-register.json` before the lockfile review lets the pull request through.

Every UI component LUX brings in for the first time here (`LuxFormFieldRadioGroup`,
`LuxFormFieldCheckbox`, `LuxButton`, `LuxFormFieldErrorMessage`) is checked against the strict
CSP: `expectNoAxeViolations` fails on a `<style>` element, as it did for `LuxAlert`. If one adds a
`<style>`, build its markup and LUX classes locally, as `Melding` does, and record it under the
task.

### Task 23b: DMN version 23

**Files:**

- Modify: `dmn/bereken_isolatie_opties.dmn`, `dmn/README.md`
- Create: `scripts/evaluate-dmn-local.sh`

**Interfaces:**

- Produces: the decision `bereken_isolatie_opties` with seven new inputs (`subsidie_per_m2`,
  `subsidie_min_rd`, `subsidie_min_m2`, `subsidie_max_m2`, `graaddagen`, `kwh_per_m3_gas`,
  `gasprijs_per_m3`) and the same eleven outputs, computed as the spec's "DMN" table says.

- [x] **Step 1:** Add the seven inputs to the decision. They are variables the request sends, not
      input columns of the table (like `lambda_w_mk` today). Keep the key, the three input
      columns, every output name and type, and the hit policy.
- [x] **Step 2:** Rewrite the output entries of the four rules:
  - `extra_dikte_mm`, `materiaal_kosten`, `installatie_kosten`, `totale_kosten`: unchanged.
  - `besparing_jaar`:
    `decimal(dak_oppervlakte_m2 * (1 / huidige_r_waarde - 1 / doel_r_waarde) * graaddagen * 24 / 1000 / kwh_per_m3_gas * gasprijs_per_m3, 0)`.
  - `subsidie`: `if (doel_r_waarde - huidige_r_waarde) >= subsidie_min_rd and dak_oppervlakte_m2 >= subsidie_min_m2 then decimal(min(min(dak_oppervlakte_m2, subsidie_max_m2) * subsidie_per_m2, <totale_kosten expression>), 0) else 0`.
  - `netto_kosten`: the `totale_kosten` expression minus the `subsidie` expression.
  - `terugverdientijd`: `if <besparing_jaar expression> > 0 then decimal(<netto_kosten expression> / <besparing_jaar expression>, 1) else null`.
  - `aanbevolen` for the rule with target `t` and previous target `p` (none for 3.0):
    `(t - huidige_r_waarde) >= subsidie_min_rd and dak_oppervlakte_m2 >= subsidie_min_m2 and (p - huidige_r_waarde) < subsidie_min_rd`.
    For 3.0 the last condition is left out.
  - `aanbeveling`: `if <aanbevolen expression> then "Dit is de goedkoopste keuze waarmee u subsidie kunt krijgen." else ""`.
    A decision table cannot refer to its own outputs, so the expressions are repeated, as today.
    Follow Operaton's FEEL: `not(x)`, not `not x`; `min(a, b)` with two arguments.
- [x] **Step 3:** `scripts/evaluate-dmn-local.sh` evaluates the decision on local Operaton for
      the demo roof (R 2,8; 120 m²) and the four targets, with the parameters from the spec's
      "DMN" table, and prints one line per target. It refuses any host but `localhost:8081`, like
      `deploy-dmn-local.sh`.
- [x] **Step 4:** Run `bash scripts/deploy-dmn-local.sh`, then `bash scripts/evaluate-dmn-local.sh`.
      Expected: exactly the values in the spec's table under "Endpoints" (R 3,0: € 277, € 0,
      € 32, 8,8; R 4,0: € 1.663, € 0, € 142, 11,7; R 6,0: € 4.435, € 0, € 253, 17,5; R 8,0:
      € 7.207, € 1.950, € 308, 17,0, recommended, with the new `aanbeveling`). Then one roof of
      15 m² (no subsidy, nothing recommended) and one at R 1,0 (R 6,0 recommended: the first to
      add 3,5). A difference is a defect in the DMN, not in the spec: stop and report it.
- [x] **Step 5:** `dmn/README.md`: the new inputs and their meaning, the new formulas, version 23,
      that the amounts are no longer fixed per rule, the recommendation rule, and the evaluate
      script. Note that `operaton.open-regels.nl` runs version 22 until the owner deploys 23.
      Deviation agreed with the owner on 1 December 2026: `terugverdientijd` divides the cost
      after subsidy by the saving as shown (`besparing_jaar`, whole euros), as the plan's
      Step 2 formula reads. The spec's table had used the unrounded saving; it is corrected
      to R 3,0: 8,7 and R 8,0: 17,1 (R 4,0 and R 6,0 do not change), so the citizen's own
      sum gives the payback shown.
      Result on local Operaton (its version 3 of the decision), 1 December 2026: the demo roof
      gives R 3,0: € 277, € 0, € 32, 8,7; R 4,0: € 1.663, € 0, € 142, 11,7; R 6,0: € 4.435,
      € 0, € 253, 17,5; R 8,0: € 7.207, € 1.950, € 308, 17,1, recommended with the new text.
      A 15 m² roof: no subsidy, nothing recommended. R 1,0: R 6,0 recommended (adds 5,0; R 4,0
      adds 3,0).
- [x] **Step 6:** After owner go-ahead, commit `feat(dmn): calculate subsidy and saving, and recommend the cheapest option with subsidy`.

### Task 23c: Contract and API 1.5.0

**Files:**

- Modify: `api/openapi.yaml`, `api/CHANGELOG.md`, `api/src/operaton/parameters.js`,
  `api/src/operaton/parameters.test.js`, `api/src/operaton/client.js`,
  `api/src/operaton/client.test.js`, `api/src/resources/dakisolatie.js`,
  `api/src/resources/dakisolatie.test.js`, `api/src/resources/aannemers.js`,
  `api/src/resources/aannemers.test.js`, `api/src/mock/teksten.js`, `src/api/schemas.ts`,
  `src/api/schemas.test.ts`, `api/test/inhoud.test.js`

**Interfaces:**

- Produces: `Aannemer.toestemmingstekst: { kort, juridisch }` (required); the DMN inputs in every
  Operaton request; `uitgangspunten` with the new parameters; contract examples from version 23;
  `info.version: 1.5.0`.

- [x] **Step 1: Contract first.** In `api/openapi.yaml`: add `toestemmingstekst` to `Aannemer`
      (both strings required, with descriptions in Dutch as the other fields have); replace the
      examples of `getDakisolatie` (both), `listAannemers`, `createToestemming` and
      `getToestemming` with the handlers' output after Steps 3–4 (generate them, do not type
      them); set `info.version` to `1.5.0`. Run `npm run lint:contract`. Expected: no errors.
- [x] **Step 2: Write failing tests:**
  - `parameters.test.js`: `buildIsolatieParams` adds the seven inputs with the spec's values.
  - `client.test.js`: the request sends them with the right types (`Double` for the amounts and
    factors, `Integer` for the areas and degree days).
  - `dakisolatie.test.js`: `uitgangspunten` lists, in this order, `Warmtegeleiding
isolatiemateriaal`, `Materiaalprijs`, `Arbeidsprijs`, `Subsidie ISDE` (`€ 16,25 per m²`),
    `Voorwaarde subsidie` (`Extra isolatie minstens Rd 3,5; dak 20 tot 200 m²`), `Graaddagen per
jaar` (`2.900`), `Warmte per m³ gas` (`8,8 kWh`), `Gasprijs` (`€ 1,40 per m³`); a DMN result
    with no `aanbevolen` true gives four options with `aanbevolen: false`; a result whose
    `terugverdientijd` is null is accepted and the option still validates (contract: make
    `terugverdientijdJaar` nullable if the test shows it must be, as a 1.5.0 addition).
  - `aannemers.test.js`: every contractor has `toestemmingstekst.kort` containing its own name,
    and a non-empty `juridisch`; `api/test/inhoud.test.js` still finds no `{…}`.
  - `schemas.test.ts`: the contract's new examples parse; an `Aannemer` without
    `toestemmingstekst` fails.
- [x] **Step 3:** Run `npm run test:api` and `npm test`. Expected: FAIL.
- [x] **Step 4:** Implement: the parameters, the request, the formatted `uitgangspunten`, the
      mock consent texts in `api/src/mock/teksten.js` (B1, marked as sample text, covering what
      the spec lists for `juridisch`), and the zod schema.
- [x] **Step 5:** Run `npm run test:api`, `npm test`, `npm run lint:contract`, `npm run typecheck`.
      Expected: PASS. Then, with local Operaton on version 23, `npm run dev` and open
      `/api/v1/woningen/w-7f3a/dakisolatie`: R 8,0 recommended, the values of Task 23b.
- [x] **Step 6:** `api/CHANGELOG.md`, 1.5.0: consent texts per contractor, the new assumptions,
      examples from DMN version 23.
      Done on 1 December 2026. Package version (owner): `api/package.json` and the
      lockfile's own two `version` fields move to 1.5.0 with the contract, as every earlier
      contract version did, so the promotion of Part 3 (Task 27) needs
      `api/docs/sbom/lvg-api-1.5.0.cdx.json`, written in the release step.
      `terugverdientijdJaar` is nullable, as the test showed it must be: version 23 gives no
      payback time when an option saves nothing, and the API used to turn that into 0 years.
      The client accepts a null `terugverdientijd`; a missing one is still an error. The
      `juridisch` paragraphs are separated by a blank line, stated in the contract and the zod
      schema, so the consent page can render them as paragraphs (Task 25). The examples are
      generated by calling the handlers (scenario `drie-woningen`, clock at 19 November 2026
      like the other examples, local Operaton on version 23) and spliced into the five
      `value:` blocks only; the consent examples come out unchanged. `api/test/inhoud.test.js`
      needed no change: it already checks `/aannemers` for `{…}`. Step 5's dev-server check
      was made through the same handlers against local Operaton (R 8,0 recommended; € 5.257
      after subsidy; 17,1 years).
- [x] **Step 7:** After owner go-ahead, commit `feat(api): consent texts, and the subsidy and saving assumptions of DMN version 23`.

### Task 24: Dakisolatie page

**Files:**

- Create: `src/pages/DakisolatiePage.tsx`, `src/pages/DakisolatiePage.test.tsx`,
  `src/features/dakisolatie/HuidigDak.tsx`, `src/features/dakisolatie/Advies.tsx`,
  `src/features/dakisolatie/OptieVergelijking.tsx` (with `.module.scss`),
  `src/features/dakisolatie/VolgendeStap.tsx`, `src/components/KnopLink.tsx` (with
  `.module.scss`), `e2e/dakisolatie.spec.ts`
- Modify: `src/routes.tsx` (the Dakisolatie route renders the page), `src/components/Melding.tsx`
  (type `ok`), `src/components/icons/index.tsx` (a check icon), `src/lib/format.ts` (R-values
  with one decimal), `src/lib/format.test.ts`, `src/components/componenten.test.tsx`

**Interfaces:**

- Produces: `KnopLink` (a router link with LUX's primary or secondary button classes);
  `Melding` type `ok`; `formatRWaarde(6) → '6,0'`.

- [x] **Step 1: Write failing tests**, from the contract's examples (`berekend`,
      `niet-beschikbaar`), and one example changed in the test to have no `aanbevolen` option:
  - Card 1 shows the four rows of spec section 7 with `Glaswol, 100 mm`, `2,8 m²·K/W` and its
    info button, `120 m²`, `Zadeldak`, `Bron: Kadaster, BAG, LVG` and `Klopt dit niet?`.
  - `berekend`: the `ok` box has the heading `Wij adviseren isolatie tot R 8,0.`, the DMN's text,
    and the six values; the table has its caption, four rows, and `R 8,0 (aanbevolen)` as the
    recommended row's header; the list (mobile) has the same four options; the accordion lists
    every `uitgangspunt` and the date.
  - No recommended option: no `ok` box; the sentence from the spec; the comparison is there.
  - `niet-beschikbaar`: an error `Melding` with the `burgerActie`; no comparison; no
    `Offerte aanvragen bij een aannemer`; card 3 says it cannot be requested now.
  - With `deel-met-aannemer`: `Offerte aanvragen bij een aannemer` links to `…/aannemer`. The
    ISDE link is external.
  - With the navigation state `{ geweigerd: true }`: the info `Melding` `U heeft geen gegevens
gedeeld.` above card 1.
  - The breadcrumb, back link (`Energielabel`) and title; no axe violations; no `<style>`.
  - `format.test.ts`: `formatRWaarde(8) → '8,0'`, `formatRWaarde(2.8) → '2,8'`.
- [x] **Step 2:** Run `npm test`. Expected: FAIL.
- [x] **Step 3:** Implement with the copy of spec section 7. The table and the list are both
      rendered; `OptieVergelijking.module.scss` shows the table from 768 px and the list below
      (`display: none` on the other). Amounts through `formatEuro`, years through `formatGetal`.
      No arithmetic: every figure is the API's.
- [x] **Step 4:** `e2e/dakisolatie.spec.ts`: from the property page through Energielabel to
      Dakisolatie with the real API: R 8,0 recommended, the table on desktop and the list on
      mobile, axe passes. A second test intercepts `/api/v1/woningen/*/dakisolatie` with the
      contract's `niet-beschikbaar` example and checks the message and the missing button. CSP
      violations fail the test, as in every walkthrough.
- [x] **Step 5:** Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`,
      `npm run check-bundle`, `npm run test:e2e` (local Operaton on version 23). Expected: PASS.
      Done on 1 December 2026: 196 front-end tests, 32 walkthroughs (local Operaton on
      version 23). An option whose `terugverdientijdJaar` is null shows `Geen besparing` in
      the table, the list and the highlighted box (owner). The payback keeps its decimal: the
      spec's example `17 jaar` is `17,1 jaar`, since the page rounds nothing. The spec names no
      header for the column of targets; the table says `Isoleren tot` (B1, open for G&B).
      `kruimelsWoning` (`src/pages/paginaKader.ts`) takes optional steps between the property
      and the page, for `… › Energielabel › Dakisolatie`; its other callers are unchanged.
      Extra files: `HuidigDak.module.scss` (the small, subdued `Bron:` line),
      `Advies.module.scss` (the level-3 headings), and navigation state in
      `src/test/render.tsx` for the `{ geweigerd: true }` test. `KnopLink` is an `a` with
      LUX's button classes, so no LUX component and no new `<style>` is added. The owner
      deployed version 23 to `operaton.open-regels.nl` on 1 December 2026
      (`bereken_isolatie_opties:23:5fe4974c-ed7c-11f1-938d-9ede454954c0`; R 8,0 gives
      € 5.257, € 308 and 17,1, recommended), so the walkthrough holds in CI as well.
- [x] **Step 6:** After owner go-ahead, commit `feat: add the roof insulation advice page`.

### Task 25: Consent steps

**Files:**

- Create: `src/pages/AannemerKiezenPage.tsx`, `src/pages/ToestemmingPage.tsx`,
  `src/pages/ToestemmingGegevenPage.tsx`, each with a `.test.tsx`;
  `src/features/toestemming/Gegevenssets.tsx`, `src/features/toestemming/Termijnen.tsx` (with
  `.module.scss`); `e2e/toestemming.spec.ts`
- Modify: `src/routes.tsx` (the three routes render their pages; the toestemming route gets an
  `action` and a loader that reads `?aannemer=`), `src/api/acties.ts` (the routes of
  `terug-naar-woning` and `beheer-gegevens` if the tests show they are missing),
  `src/pages/NietGevondenPage.tsx` (a `toestemming` variant)

**Interfaces:**

- Consumes: `haalAannemers`, `geefToestemming`, `haalToestemming` (`src/api/wonen.ts`).
- Produces: `toestemmingAction` (posts, redirects on 201, returns the API's `burgerActie` on
  400); `toestemmingLoader` (redirects to 8a without a known `aannemer`).

- [x] **Step 1: Write failing tests:**
  - 8a: one radio option per contractor with its specialism; no preselection; submitting
    without a choice shows `Kies een aannemer.` and moves focus to the group; with a choice the
    form goes to `…/toestemming?aannemer=a-91d2`; `Annuleren` leads to Dakisolatie.
  - 8b loader: without `aannemer`, or with an unknown one, it redirects to 8a.
  - 8b page: the summary (`Aanvrager`, `Doel`); four sets, the two required ones with
    `Verplicht — staat vast` and no control, `Energiegegevens` checked, `Advies dakisolatie`
    unchecked; three durations with `14 dagen` selected and `verloopt op [date]`; the API's
    `kort` text; the legal text in a closed accordion; `Toestemming geven` disabled and described
    by the hint until the box is ticked.
  - 8b action: posts `{ aannemerId: 'a-91d2', gegevenssets: ['woning-en-dak',
'huidige-isolatie', 'energiegegevens'], termijnDagen: 14 }` (stub `geefToestemming`) and
    redirects to `…/toestemming/TS-2026-1119-0001`; a 400 keeps the form with the choices made
    and shows the `burgerActie` in an error `Melding` that takes focus.
  - `Weigeren` navigates to Dakisolatie with `{ geweigerd: true }` and posts nothing.
  - 8c: the `ok` box, the five data-list rows, `Beheer gegevens` to "Nog niet beschikbaar",
    `Terug naar uw woning ›` to the property; a 404 gives `Deze toestemming is niet gevonden`.
  - Each page: breadcrumb, back link, title, no axe violations, no `<style>`.
- [x] **Step 2:** Run `npm test`. Expected: FAIL.
- [x] **Step 3:** Implement with the copy of spec section 8. The form is a React Router `Form`
      (`method="post"` on 8b, `method="get"` on 8a); controlled state only for the read-checkbox
      and the choices that must survive a 400. No business rule in the page: which sets are
      required, which duration is the default and what the expiry dates are all come from the API.
- [x] **Step 4:** `e2e/toestemming.spec.ts`: the whole flow with the real API, by keyboard only
      (Tab, Space, Enter), from Dakisolatie to 8c with a `TS-` reference, on both viewports; axe on
      each step; `Weigeren` returns to Dakisolatie with the message.
- [x] **Step 5:** Run every check from Task 24, Step 5. Expected: PASS.
      Done on 1 December 2026: 220 front-end tests, 38 walkthroughs. The four LUX components
      new here render no `<style>` of their own (the CSS LUX injects when it loads is moved
      into the stylesheet by the build). `LuxFormFieldCheckbox` puts `name` on its wrapper, not
      on the input, and leaves a label that is not plain text unconnected, so the optional
      sets' `Delen` boxes are `LuxCheckbox` inside LUX's form-field markup
      (`Gegevenssets.tsx`); the read checkbox, with a plain label and nothing to send, keeps
      `LuxFormFieldCheckbox`. Each `Delen` box's accessible name adds the set's name, hidden on
      screen (`Delen Energiegegevens`), so a screen reader hears them apart. The duration
      group has the legend `Termijn` under the section heading, which the spec does not name.
      The breadcrumbs run through Energielabel and Dakisolatie (`kruimelsDakisolatie` and
      `dakisolatiePad` in `paginaKader.ts`); the last step of 8b is `Toestemming`. A consent
      the API does not know shows the new `toestemming` variant of `NietGevondenPage`, chosen
      in `RouteFout` when the route has a `kenmerk`. `src/api/acties.ts` needed no change: both
      actions were routed already. Extra files: `Formulier.module.scss` (buttons, hint, the
      focus ring of the error box) and `ToestemmingGegevenPage.module.scss`. The walkthrough
      gives focus to a control and operates it with Space and Enter (Tab between the read
      checkbox and the button), on both viewports.
      The first build followed the spec's text but not the wireframe's layout, which the owner
      pointed out; 8b was then restyled after wireframe 2b: one form card with a shaded summary,
      numbered steps, compact data-set blocks (name and source on one line, the tag or the
      checkbox on the right, the elements as chips, an optional set shaded green when shared and
      dimmed when not), the legal text behind a link-style button (`JuridischeTekst.tsx`), and the
      read checkbox with the buttons below a dashed line, the hint beside them. The spec's
      decisions stay: a checkbox instead of the switch, the data sets and purpose from the API,
      and the durations as radio options. Copy not in the spec, under an optional set (open for
      G&B): `Optioneel — u kiest zelf of u dit deelt.`
- [x] **Step 6:** After owner go-ahead, commit `feat: add the contractor choice and consent steps`.

### Task 26: Remove the old page

**Files:**

- Delete: `src/components/PageHeader.jsx`, `PublicInfoSection.jsx`, `PersonalInfoSection.jsx`,
  `LoginPrompt.jsx`, `RoofInsulationModal.jsx`, `DataStatus.jsx`; `src/hooks/` (`useAuth.js`,
  `useInsulationCalculation.js`, `useProperty.js`); `src/services/` (`authService`,
  `insulationParams`, `mockPropertyData`, `operatonService`, `propertyService`, and their tests);
  `src/lib/latestRequest.js` and its test
- Modify: `package.json` and `package-lock.json` (uninstall `lucide-react`; drop `js,jsx` from
  the `src/**` lint-staged pattern), `eslint.config.mjs` (remove the `src/**/*.{js,jsx}` block
  and the comment that names Task 26; keep `eslint-plugin-react` and `eslint-plugin-react-hooks`
  if the TypeScript block uses them), `README.md` (the paragraph on the old dashboard),
  `CLAUDE.md` (repository map: `src/` is no longer "being replaced"),
  `docs/superpowers/specs/2026-11-19-mijnoverheid-wonen-ux-design.md` (Sources: the old flow is
  gone)

- [x] **Step 1:** Ask the owner to stop the dev server. Delete the files and uninstall
      `lucide-react`; the owner runs `npm ci`. Run `git ls-files 'src/**/*.js' 'src/**/*.jsx'`.
      Expected: nothing. `git grep -n "lucide\|services/\|hooks/use" -- src` returns nothing.
- [x] **Step 2:** Clean the configuration as listed. The dependency gate sees a removal only;
      `dependency-register.json` needs no entry.
- [x] **Step 3:** Run all checks: `npm run lint`, `npm run typecheck`, `npm test`,
      `npm run test:api`, `npm run lint:contract`, `npm run check-format`, `npm run build`,
      `npm run check-bundle`, `npm run test:e2e`. Expected: all pass.
      Done on 1 December 2026, with the dev server stopped by the owner: the 20 files are
      deleted and `lucide-react` is uninstalled; no `.js` or `.jsx` file is left in `src/`,
      and nothing refers to the old code. `eslint-plugin-react` and `eslint-plugin-react-hooks`
      stay: the TypeScript block uses them. The released SBOM of 2026.11.0 still lists
      `lucide-react`, as it should. All checks pass: 206 front-end tests (the old services'
      tests went with them), 262 API tests, 38 walkthroughs. The owner runs `npm ci` before the
      next `npm run dev`.
- [x] **Step 4:** After owner go-ahead, commit `refactor: remove the single-page dashboard`.

### Task 27: Ship Part 3

- [x] **Step 1:** The owner deploys `dmn/bereken_isolatie_opties.dmn` (version 23) to
      `operaton.open-regels.nl` and confirms with `GET /engine-rest/decision-definition/key/bereken_isolatie_opties`
      that version 23 is the latest. Until then the deployed sites would show version 22's
      numbers next to version 23's assumptions; so this comes before the pull request.
- [x] **Step 2:** Push and open a pull request into `acc`. CI runs every check and the
      walkthroughs. On the preview, the owner completes Woning → Energielabel → Dakisolatie →
      aannemer → toestemming → gegeven on desktop and at 375 px, once by keyboard only and once
      with a screen reader on 8b, checks the console for CSP errors, and checks that the numbers
      match the spec's table.
- [x] **Step 3:** Record the iteration in `docs/runbook.md` (what Part 3 built, what differs from
      the design, the open questions answered), and update #37 with what iteration 2 aligned.
      After the merge, promote `acc` to `main` when the owner says so; then the owner does
      Task 23a's Step 7 (link previews) if it is still open.
      Done on 1 December 2026: version 23 is on `operaton.open-regels.nl` (Task 24's note), and
      #53 is merged into `acc`. The runbook records Part 3 in the design commit of Part 4; the
      update of #37 and the promotion to `main` move to Task 31, so iteration 2 ships to the
      stable release once, with Part 4.

## Part 4: Beheer gegevens and design fixes

Designed with the owner on 1 December 2026 (spec, "Part 4, 1 December 2026", sections 7, 8,
"Design fixes" and 10; reference designs in `docs/designs/part-4/`). Order: first the fixes to
the Part 3 pages (they touch 8c, which the new pages link from), then the contract and API, then
the pages.

Branch: `feat/beheer-gegevens` from an up-to-date `acc`, holding the design commit. One pull
request for the whole part.

No new dependencies are expected. If one turns out to be needed, stop and ask: it needs an entry
in `dependency-register.json`.

The reference designs show the content column only, in approximated LUX styling. Where a
reference design and the spec's text differ, the text is leading; where the text leaves a visual
detail open, follow the reference design and the existing components (tokens, spacing, the
card and list patterns already built).

### Task 28: Design fixes to the Part 3 pages

**Files:**

- Modify: `src/features/dakisolatie/HuidigDak.tsx` (with `.module.scss`),
  `src/features/dakisolatie/Advies.tsx` and `Advies.module.scss`,
  `src/features/dakisolatie/OptieVergelijking.tsx` and `.module.scss`, `src/components/Tabel.tsx`
  (an optional visually hidden caption), `src/components/DataList.tsx` (a `compact` variant, if
  the tests show the list needs it), `src/pages/ToestemmingPage.tsx` and `.module.scss`,
  `src/features/toestemming/Gegevenssets.module.scss`, `src/features/toestemming/Termijnen.tsx`,
  `src/pages/ToestemmingGegevenPage.tsx` and `.module.scss`, the matching tests,
  `e2e/dakisolatie.spec.ts`, `e2e/toestemming.spec.ts`
- Create: `src/features/toestemming/TermijnKeuze.tsx` (with `.module.scss`), if `Termijnen`
  does not take the disclosure cleanly

**Interfaces:**

- Produces: `Tabel` with `verborgenBijschrift`; `TermijnKeuze` (the default line, `Aanpassen`,
  the radio group labelled by the step heading); no API change.

- [x] **Step 1: Write failing tests:**
  - Dakisolatie: the R-waarde info button is in the value cell (`dd`), after the text; the
    table's caption exists and is visually hidden (the class), `Alle mogelijkheden` is visible;
    the amount cells carry the no-wrap class; the mobile list's recommended option has the tag
    `Aanbevolen` and the heading `R 8,0` with a visually hidden `(aanbevolen)`.
  - 8b: step 2 shows `14 dagen (standaard) · verloopt op 15 december 2026` (contract example
    dates) and a button `Aanpassen` with `aria-expanded="false"`; the radio group is in the DOM,
    `hidden`, and still submits `termijnDagen`; `Aanpassen` opens it; choosing 30 days changes
    the line to `30 dagen · verloopt op …` without `(standaard)`; after a 400 the group is open
    with the chosen value; no visible text `Termijn`; the group's accessible name is the step
    heading.
  - 8c: the lead sentence, the summary data list in the shaded box, `Terug naar uw woning` as a
    link with LUX's primary button classes, the line `U kunt deze toestemming altijd intrekken
via Beheer gegevens.`; no `Melding`; one H1, no second heading with the same text.
  - Each page: no axe violations, no `<style>`.
- [x] **Step 2:** Run `npm test`. Expected: FAIL.
- [x] **Step 3:** Implement as the spec describes, with the layout of the reference designs
      (`dakisolatie-*.png`, `toestemming-*.png`, `gegeven-desktop.png`). Mobile rules apply below
      768 px (`_mixins.scss`). The disclosure state is local component state; the page computes
      no date (the lines use the API's `verlooptOp`).
- [x] **Step 4:** Update the walkthroughs: 8b by keyboard opens `Aanpassen`, picks 30 days and
      sees the line change; the mobile project checks the full-width buttons and that the hint
      follows the checkbox in the DOM.
- [x] **Step 5:** Run `npm test`, `npm run typecheck`, `npm run lint`, `npm run check-format`,
      `npm run build`, `npm run check-bundle`, `npm run test:e2e`. Expected: PASS. Open the three
      pages in the browser at 1280 px and 375 px and compare with the reference designs; report
      any difference you kept, with its reason, under this task.
      Done on 1 December 2026: 214 front-end tests; 39 walkthroughs (two full parallel runs),
      compared in the browser at 1280 and 375 px with the reference designs. Decided and found:
      the contract examples are dated with the clock at 19 November 2026, so the tests read
      `14 dagen (standaard) · verloopt op 3 december 2026` and `19 december` for 30 days, not
      `15 december` (the reference designs use 1 December). `--lux-space-md` and `--lux-space-sm`
      do not exist in this LUX version; the card on mobile uses `--lux-space-200` and the set
      blocks `--lux-space-150`. `LuxFormFieldRadioGroup` always names its group by its own
      legend, so `TermijnKeuze` (which replaces `Termijnen`) uses `LuxFormFieldRadioOption` in
      LUX's radio-group markup, named by the step heading; LUX leaves each option's description
      unlinked to its radio. The page is a script application, so the spec's "without script
      the choices are open" does not apply; after a 400 they open with the choice kept. New
      props: `DataList` `infoNaWaarde` and `compact`, `Tabel` `verborgenBijschrift` and
      `getallen`, `ContentCard` `className` (8b's mobile padding). The comparison table has a
      fixed layout with a 46 rem minimum (it scrolls sideways in a narrower card), a 10 rem first
      column, narrower cell padding and hyphenation only in the last header, so at 1280 px in
      the frame the headers match the reference (`Kosten na / subsidie`, `Terugver-dientijd`).
      LUX's button keeps `max-inline-size: fit-content`; 8b's mobile buttons and 8c's button
      lift it. 8c's button is full width at every width: the text sets it for mobile and the
      reference shows it on desktop too. The source in a set block is one text (`bron: …`), with
      a decorative `· ` on desktop and a capital on mobile, so a screen reader hears it once.
      The walkthroughs wait up to 15 s for Dakisolatie (`ADVIES_BEREKEND` in `e2e/support.ts`):
      in a full run six workers call Operaton at once and the default 5 s was too short;
      serially the pages load well within it. Differences kept: none beyond these.
- [x] **Step 6:** After owner go-ahead, commit `fix: align Dakisolatie and the consent steps with the design`.

### Task 29: Contract and API 1.6.0

**Files:**

- Modify: `api/openapi.yaml`, `api/CHANGELOG.md`, `api/package.json` and `api/package-lock.json`
  (version 1.6.0, as before), `api/src/resources/toestemmingen.js` and its test,
  `api/src/resources/wonen.js` and its test, `api/src/resources/woningen.js` (the `acties` of
  `getWoning`) and its test, `api/src/mock/teksten.js` (log texts, AVG text, privacy contacts),
  `api/src/core/router.js` (the two new routes; `Accept` negotiation for the overview, beside
  the existing language negotiation), `api/src/core/http.js` (a CSV response) and their tests,
  `api/src/functions/lvg.test.js` (a withdrawal through the adapter), `api/test/inhoud.test.js`, `api/test/examples.test.js`, `src/api/schemas.ts`,
  `src/api/schemas.test.ts`
- Create: `api/src/mock/toestemmingen.js` (the history), `api/src/mock/toestemmingen.test.js`

**Interfaces:**

- Produces: `GET /toestemmingen` (JSON and CSV), `POST /toestemmingen/{kenmerk}/intrekking`,
  the extended `Toestemming`, `ToestemmingInLijst`, `ToestemmingenOverzicht`, the response
  `Conflict` (409), the Wonen card `toestemmingen`, `Woning.acties`, `info.version: 1.6.0`.

- [x] **Step 1: Contract first.** Add the paths, schemas and the `Conflict` response as the
      spec's "Contract additions for Part 4" lists, with Dutch descriptions like the rest, and an
      example for every response (the CSV example as a `text/csv` string of the header and two
      rows). `Toestemming`'s new fields are required except `ingetrokkenOp` and
      `opgehaaldeGegevens`. Run `npm run lint:contract`. Expected: no errors. If the ADR ruleset
      objects to `intrekking` as a sub-resource or to the CSV representation, stop and ask.
- [x] **Step 2: Write failing tests:**
  - `toestemmingen.test.js` (mock): with the clock at 1 December 2026, `een-woning` gives the
    four history consents with the kenmerken `TS-2026-1129-9004`, `TS-2026-1126-9003`,
    `TS-2026-1022-9002`, `TS-2026-1106-9001`, the statuses `actief`, `opgehaald`, `verlopen`,
    `ingetrokken`, and the dates of the spec's table; `drie-woningen` puts WarmteWerken on
    `w-2c91` and DakTotaal on `w-b04e`; `geen-woning` none. With the clock at 19 November 2026
    (the examples' clock) the statuses are the same.
  - Overview: newest first; a consent given in this instance (POST) appears first, `actief`;
    another scenario's consents never appear; `download-overzicht` only when not empty.
  - CSV: `Accept: text/csv` gives `text/csv; charset=utf-8`, the BOM, the header row, one row per
    consent in the same order, `;` separator, quotes around fields that hold `;` or `"`, and the
    `Content-Disposition`; `Accept: application/xml` gives 406.
  - Detail: `logboek` newest first, `datum` per status, `opgehaaldeGegevens` only for consents
    with a fetch, `trek-in` only for `actief` and `opgehaald`, `beheer-gegevens` with `href:
/api/v1/toestemmingen`.
  - Withdrawal: 201 for `TS-…-9003` with `status: ingetrokken`, `ingetrokkenOp`, a new first log
    line `Toestemming ingetrokken`, no `trek-in`; a second withdrawal 409 with the spec's
    `burgerActie`; `TS-…-9002` (expired) 409; unknown 404; another scenario 404. The withdrawal
    of a history consent holds for later requests in the same instance and scenario.
  - Wonen: four cards, the last `toestemmingen` with the action `beheer-gegevens`. Woning:
    `acties` with `beheer-gegevens`.
  - `inhoud.test.js` finds no `{…}`; `examples.test.js` validates every new example.
  - `schemas.test.ts`: the new examples parse; a `ToestemmingInLijst` with an unknown `status`
    fails.
- [x] **Step 3:** Run `npm run test:api` and `npm test`. Expected: FAIL.
- [x] **Step 4:** Implement. The status follows the spec's order and is computed only in the API;
      the mock history is built from `vandaag()` on each request (so it stays consistent across
      midnight) and withdrawals are kept in a per-scenario map in the same capped memory as new
      consents. Mock privacy addresses use the `.example` domain.
- [x] **Step 5:** Run `npm run test:api`, `npm test`, `npm run lint:contract`,
      `npm run typecheck`. Expected: PASS.
- [x] **Step 6:** `api/CHANGELOG.md`, 1.6.0: the overview and its CSV, the withdrawal, the new
      consent fields, the Wonen card and `Woning.acties`.
      Done on 1 December 2026: 311 API tests, 220 front-end tests, 39 walkthroughs; the ADR
      linter accepts the `intrekking` sub-resource and the CSV representation. Decided and
      found: the history reaches the resource through the source layer
      (`registers.getToestemmingHistorie`, `registers.getAannemer`); the date and time helpers
      moved to `api/src/core/tijd.js` (re-exported by `shared.js`) to avoid an import cycle;
      times carry the Amsterdam offset of their own date, so a history date in October gets
      `+02:00`. An expiry is logged at 23:59 of the last valid day, and `Verlopen op` is that
      day; WarmteWerken's fetch is at 09:30 on D−39 (the spec gives no time). The mock privacy
      address is the name made into a slug (`privacy@daktotaal-b-v.example`). A refused
      representation answers 406 with `Vorm niet beschikbaar`. Both hosts
      (`api/src/functions/lvg.js` and `vite/lvgApiPlugin.js`, not in the file list) send a text
      body unchanged instead of as a JSON string. `api/test/contract.js` picks the declared
      media type that matches the response, and skips a header marked `required: false` (the
      CSV's `Content-Disposition`). Tests that name a history kenmerk fix the clock. The
      examples are generated from the handlers (clock at 19 November 2026, `drie-woningen`):
      `getToestemming` shows the fetched history consent, with its log and the AVG box; the CSV
      example is a JSON-escaped string, so its CR LF and byte order mark survive. Brought
      forward from Task 30: `src/api/acties.ts` routes `beheer-gegevens` to
      `/nl/wonen/beheer-gegevens`, so 8c keeps its link now that the API's href changed (the
      page follows in Task 30); the 8c test reads the `createToestemming` example, the consent
      just given.
- [x] **Step 7:** After owner go-ahead, commit `feat(api): consent overview, log, withdrawal and CSV export`.

### Task 30: Beheer gegevens pages

**Files:**

- Create: `src/pages/BeheerGegevensPage.tsx`, `src/pages/ToestemmingDetailPage.tsx`,
  `src/pages/ToestemmingIntrekkenPage.tsx`, `src/pages/ToestemmingIngetrokkenPage.tsx`, each
  with a `.test.tsx` (and `.module.scss` where needed); `src/features/beheer/ToestemmingenLijst.tsx`,
  `src/features/beheer/Logboek.tsx`, `src/features/beheer/DownloadKnop.tsx`,
  `src/features/beheer/AvgKader.tsx` (with `.module.scss`); `src/components/StatusLabel.tsx`,
  `src/components/GegevensChips.tsx` (with `.module.scss`); `e2e/beheer-gegevens.spec.ts`
- Modify: `src/routes.tsx` (four routes under `/nl/wonen/beheer-gegevens`, the action of 10c),
  `src/api/wonen.ts` (`haalToestemmingen`, `haalToestemmingenCsv`, `trekToestemmingIn`),
  `src/api/client.ts` (a CSV request: `Accept: text/csv`, the scenario header, a `Blob`, the same
  errors), `src/api/acties.ts` (`beheer-gegevens` → `/nl/wonen/beheer-gegevens`; `trek-in` →
  `…/[kenmerk]/intrekken`, with `kenmerk` in `ActieContext`), `src/pages/paginaKader.ts`
  (`BEHEER_PAD`, `kruimelsBeheer`), `src/pages/NietGevondenPage.tsx` and `RouteFout.tsx` (the
  `toestemming` variant links per route), `src/pages/WoningPage.tsx` (the `beheer-gegevens`
  link), `src/features/toestemming/Gegevenssets.tsx` (use `GegevensChips`),
  `src/frame/StandInFrame.tsx` and its test (the band's sentence; hidden in print),
  `src/lib/format.ts` (`formatDatumTijd`, `Intl` only) and its test

**Interfaces:**

- Consumes: Task 29's contract.
- Produces: the routes of the spec's information architecture; `StatusLabel` (`status`, `tekst`;
  the colour per status is presentation, the text is the API's).

- [x] **Step 1: Write failing tests**, from the contract's examples:
  - 10a: the title, breadcrumb and back link; the card title and text; one link per consent in
    the API's order, its name containing the company, line 2, the tag text and the date line;
    `1 gegevensset` and `3 gegevenssets`; the download button only with `download-overzicht`;
    an empty list shows the empty text and no button; a failed download shows the
    `burgerActie` in an error `Melding` that takes focus (stub `haalToestemmingenCsv`).
  - 10b: the tag beside the card title; the data list with `Gegeven op` as date and time; the
    chips; the log in the API's order; card 2 only with `trek-in`, its link to `…/intrekken`;
    a withdrawn consent with `opgehaaldeGegevens` shows the AVG box instead; a 404 gives
    `Deze toestemming is niet gevonden` with `Naar Beheer gegevens ›`.
  - 10c: the loader redirects to 10b without `trek-in`; the question, the data list and the
    three consequences; the action posts to `trekToestemmingIn` and redirects to `…/ingetrokken`
    on 201; a 409 shows the `burgerActie`, takes focus, hides the submit button and shows
    `Terug`.
  - 10d: the loader redirects to 10b unless `status` is `ingetrokken`; the `ok` message, the
    data list, the AVG box with the `mailto:` link only with `opgehaaldeGegevens`.
  - Wonen: four cards. Woning: `Beheer gegevens ›` to the overview. 8c: `Beheer gegevens` now
    leads to `/nl/wonen/beheer-gegevens`.
  - The frame band has the new sentence.
  - Each page: one H1 with focus after navigation, no axe violations, no `<style>`.
- [x] **Step 2:** Run `npm test`. Expected: FAIL.
- [x] **Step 3:** Implement with the copy of spec section 10 and the layout of the reference
      designs (`beheer-*.png`, `wonen-desktop.png`). `DownloadKnop` creates a `blob:` URL, clicks
      a temporary `a` with `download="toestemmingen.csv"`, and revokes the URL at once; nothing
      is kept. Check that the CSP allows the download in the walkthrough before relying on it; if
      it does not, stop and ask (the policy is not changed). Print styles hide the frame and the
      button.
- [x] **Step 4:** `e2e/beheer-gegevens.spec.ts`, on both viewports, axe on every page, CSP
      violations fail the test:
  - From Wonen to the overview: five rows after giving consent on 8c in the same test (the new
    one first), four without.
  - By keyboard only: open `TS-…-9003`, `Trek toestemming in`, confirm, land on `Toestemming
ingetrokken` with the AVG box; back to the overview, the row now says `Ingetrokken`.
  - The CSV download (`page.waitForEvent('download')`): file name, header row, five lines.
  - `geen-woning`: the empty text and no button.
- [x] **Step 5:** Run all checks: `npm run lint`, `npm run typecheck`, `npm test`,
      `npm run test:api`, `npm run lint:contract`, `npm run check-format`, `npm run build`,
      `npm run check-bundle`, `npm run test:e2e`. Expected: all pass. Open the pages in the
      browser at 1280 px and 375 px and compare with the reference designs.
- [x] **Step 6:** Update `README.md` (the pages list) and the repository map of `CLAUDE.md` if
      a path changed.
      Done on 1 December 2026: 256 front-end tests, 311 API tests, 47 walkthroughs (one
      mobile-only walkthrough skipped on desktop). Agreed deviation (owner, 1 December 2026):
      the API keeps given and withdrawn consents in memory per scenario, shared by every
      walkthrough on the preview server (both viewports in parallel, `toestemming.spec.ts`, and
      later local runs on a reused server), so withdrawing `TS-…-9003` and counting five rows
      cannot pass reliably. Each walkthrough therefore gives its own consent through 8b and
      works only on that one: the overview lists it above the four history consents, it is
      withdrawn by keyboard, and the CSV has its reference and the four history references,
      without exact totals. A consent given just now has no fetched data, so the AVG box after a
      withdrawal is covered by the unit tests of 10b and 10d (the `createIntrekking` example)
      and not in the browser. Decided and found: `formatDatumTijd` formats a moment in
      Europe/Amsterdam; the not-found page for a consent leads to Beheer gegevens when the route
      has no property; `ContentCard` takes `bijTitel` for the status tag; `Koppeling` takes
      `opAchtergrond` for a link on the grey page background, in LUX's dark blue (#01689b), as
      the brand blue reaches only 4.35:1 on #fbfbfb (axe found it on the Woning page and 10b);
      the download button uses LUX's `icon`, and at 375 px its 18 px label wraps to two lines
      with the icon on the first (the reference design's narrower font fits one line); the
      overview card has 8b's smaller mobile padding; the desktop rows use fixed column
      proportions so tags and dates line up, as in the reference design. The AVG box heading
      stays in the text colour: LUX has no dark yellow with 4.5:1 on its background. The page
      tests wait for the H1 to take focus, which `PageTitle` does in an effect. `ToestemmingPage.test.tsx` (keeps the choices open after a refused request) failed in 3 of 6 full runs and passed in isolation (15/15): the page opens the choices in an effect after the alert renders, and the test now waits for the group (256/256 in 3 full runs after).
- [ ] **Step 7:** After owner go-ahead, commit `feat: add Beheer gegevens: consent overview, detail and withdrawal`.

### Task 30a: A sandbox per browser tab

Added with the owner on 1 December 2026, after Part 4 reached `acc`: the API kept given and
withdrawn consents per scenario, shared by every visitor of an instance, so one visitor's
withdrawal showed for all. Each browser tab now gets its own sandbox, with a button to start
over (spec, "Stand-in frame and scenario switch", "Citizen identity", open question 13). Built
on `feat/sandbox-per-sessie` from `acc`, and deployed to `acc` before the promotion of
2026.12.0.

**Files:**

- Create: `api/src/core/session.js` and its test.
- Modify: `api/openapi.yaml` (parameter `Sessie`, header `X-LVG-Sessie`, on the four consent
  operations; version 1.7.0), `api/src/resources/shared.js` (`sessieOf`),
  `api/src/resources/toestemmingen.js` (state per session and scenario, the cap),
  `api/src/resources/toestemmingen.test.js`, `api/CHANGELOG.md`, `api/package.json` and its
  lockfile; `src/api/client.ts` and its test; `src/frame/StandInFrame.tsx`, a new
  `src/frame/OpnieuwBeginnen.tsx`, the frame's styles and test; `e2e/beheer-gegevens.spec.ts`,
  `e2e/frame.spec.ts`.

**Interfaces:**

- `resolveSessie(headers): string`: the `X-LVG-Sessie` value in lower case when it is a UUID,
  otherwise `'gedeeld'` (one shared sandbox). Honoured in every environment.
- `src/api/client.ts`: `SESSIE_SLEUTEL = 'lvg-sessie'`; `huidigeSessie(): string` reads the id
  or creates one with `crypto.randomUUID()`; `nieuweSessie(): string` replaces it. If storage is
  blocked, the id lives in the module for the life of the page.
- The frame's `OpnieuwBeginnen` button calls `nieuweSessie()` and navigates to `/nl/wonen`.

- [x] **Step 1: Write failing tests.**
  - API: two sessions in one scenario do not see each other's new consents or withdrawals
    (overview, detail as 404, CSV); the same session sees its own across requests; a request
    without the header, or with a value that is not a UUID, uses the shared sandbox; the
    history is unchanged for a new session after another session withdrew 9003; at 1,000
    given consents the oldest goes first.
  - Client: every request carries `X-LVG-Sessie` with a UUID that stays the same across
    requests; `nieuweSessie()` returns and then sends another one; with storage blocked the
    requests still carry one id.
  - Frame: the band shows `Opnieuw beginnen` next to the scenario switch; pressing it gives a
    new session id and goes to Wonen; no axe violations.
- [x] **Step 2:** Run `npm test` and `npm run test:api`. Expected: FAIL.
- [x] **Step 3:** The contract first (1.7.0: the header as an optional parameter on
      `createToestemming`, `getToestemming`, `listToestemmingen` and `createIntrekking`), then
      the API and the front end.
- [x] **Step 4:** Walkthroughs. Each Playwright test has its own browser context, so its own
      session: Task 30's walkthrough goes back to the plan's first version (withdraw
      `TS-…-9003` by keyboard and see the AVG box; five rows after giving a consent, four
      without; the CSV with a header and five lines). Add: `Opnieuw beginnen` after giving a
      consent shows the four history rows again; two browser contexts do not see each other's
      consent.
- [x] **Step 5:** Run all checks: `npm run lint`, `npm run typecheck`, `npm test`,
      `npm run test:api`, `npm run lint:contract`, `npm run check-format`, `npm run build`,
      `npm run check-bundle`, `npm run test:e2e`. Expected: all pass.
- [x] **Step 6:** `api/CHANGELOG.md` 1.7.0, and the runbook's scenario section.
      Done on 1 December 2026: 318 API tests, the front-end suite and 51 walkthroughs (one
      mobile-only walkthrough skipped on desktop). Decided and found: the owner named the module
      `api/src/core/session.js` (its function stays `resolveSessie`, its fallback `gedeeld`).
      A sandbox is a `ruimte`, the session and the scenario together; the scenario still
      chooses the sources. A new session is a new id, so the API needs no reset operation; the
      old session's entries go with the daily clean-up or the cap. If storage is blocked, the
      client keeps the id in memory for the life of the page. `Opnieuw beginnen` sits next to
      the scenario switch and is hidden with it. Task 30's agreed deviation in the walkthroughs
      no longer applies: they count exactly again and withdraw `TS-…-9003` with the AVG box.
      In one full walkthrough run Dakisolatie and the consent flow timed out on desktop while
      waiting for local Operaton; both passed in isolation (5/5) and in two further full runs
      (51/51), the contention recorded under Task 28.
- [ ] **Step 7:** After owner go-ahead, commit `feat: a sandbox per browser tab, with Opnieuw beginnen`, push and open a pull request into `acc`.

### Task 30b: Roof data for every property

Added with the owner on 2 December 2026. The owner found during the acceptance test for release
2026.12.0 that, with `Drie woningen`, only Voorbeeldlaan 73 B shows `Uw woning verduurzamen`.
That followed the spec (only that property had building data), but Part 4's history has roof
insulation consents on the other two, where none could be given. Built on
`fix/dakgegevens-drie-woningen` from `acc`, before the release.

**Files:**

- Create: `api/test/roofData.js` (`withoutRoofData(woningId)`, for one test).
- Modify: `api/src/mock/scenarios.js` and the tests of the registers, the consent history,
  Energielabel, Dakisolatie, contractors and consents; `e2e/woning.spec.ts`; the spec ("Mock
  data and scenarios") and the runbook's scenario table.

- [x] **Step 1: Write failing tests:** every property has building data with an R-value below
      the lowest target; the history only names properties with building data; Energielabel
      offers `bekijk-dakisolatie` for all three; a walkthrough per property to its own advice.
- [x] **Step 2:** Run `npm run test:api`. Expected: FAIL (four tests).
- [x] **Step 3:** Add the building data, evaluated first with `scripts/evaluate-dmn-local.sh`.
- [x] **Step 4:** Run all checks and the walkthroughs. Expected: all pass.
      Done on 2 December 2026: 322 API tests, 262 front-end tests, 55 walkthroughs (one
      mobile-only walkthrough skipped on desktop).
      Found: three tests for "a property without building data" asked for `w-2c91` in the
      default scenario, so they got the 404 of a property the citizen does not own. They now
      take the data away from `w-7f3a` and check the problem's title. Also found: for a roof
      that is better than a target, version 23 gives a negative thickness and negative costs.
      No mock roof reaches that; a real one could. The contract and its version (1.7.0) do not
      change: only mock data does.
- [x] **Step 5:** After owner go-ahead, commit `fix: roof data for every property in Drie woningen`, push and open a pull request into `acc`.

### Task 31: Ship Part 4

- [x] **Step 1:** Push and open a pull request into `acc`. CI runs every check and the
      walkthroughs. On the preview, the owner walks Wonen → Beheer gegevens → a consent →
      intrekken → ingetrokken, and Dakisolatie → aannemer → toestemming → gegeven → Beheer
      gegevens, on desktop and at 375 px, once by keyboard only and once with a screen reader on
      10a and 10c; downloads the CSV and opens it in a spreadsheet; checks the console for CSP
      errors; and compares the fixed pages with the reference designs.
      Done on 1 December 2026: #57 merged after the owner's walkthrough of the preview ("All
      looking good"). Task 30a followed as #58, merged and confirmed by the owner on `acc`.
- [x] **Step 2:** Record the part in `docs/runbook.md`, and update #37 with what iterations 2
      aligned (this was Task 27's last step). The persistent consent store is issue #56
      (filed on 1 December 2026).
      Done on 1 December 2026: the runbook's iteration log records Part 4 and Task 30a; #37 has
      a comment with what Part 4 aligned and three LUX findings for the port.
- [ ] **Step 3:** After the merge, promote `acc` to `main` when the owner says so, with a release
      number and SBOM as the release section of the runbook describes (API 1.7.0 since Task 30a).
      The release was cut on `acc` first, on 2 December 2026, at the owner's request: 2026.12.0,
      with both SBOMs. The promotion to `main` is still to come.
