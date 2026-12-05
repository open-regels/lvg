# Runbook: MijnOverheid Wonen

How design and build move in iterations until the Wonen pages are stable enough for the
functional design and the Logius connection. Each iteration follows the same loop and ends
with an entry in the log at the bottom.

## Roles

| Role      | Who                    | Does                                                         |
| --------- | ---------------------- | ------------------------------------------------------------ |
| Owner     | Steven Gort (ICTU)     | Decides scope, approves commits, merges, checks the UI       |
| Design    | G&B (Figma owner: Jan) | Delivers and changes the designs and their copy              |
| Planner   | Claude (chat)          | Compares designs, asks questions, updates spec and plan      |
| Builder   | Claude Code session    | Implements the plan under `CLAUDE.md`; never commits unasked |
| Publisher | Logius (MijnOverheid)  | Sets the connection conditions; receives the result          |

## The iteration loop

1. **Collect the design input.** Export the changed Figma frames, desktop and mobile, as PDF
   into `docs/LVG - Wonen - MijnOverheid - Web - G&B/`, replacing the old files under the same
   names. Add new frames under a name that says page and width, for example
   `koopwoning detail dakisolatie - desktop.pdf`. Note feedback that is not in Figma (review
   remarks, Logius answers) in the log entry for the new iteration.
2. **Compare.** The builder lists every difference between the exports and the current
   spec: copy, fields, order, layout, new pages. Differences become questions to the owner,
   one at a time, in chat.
3. **Update the spec.** Edit `docs/superpowers/specs/2026-11-19-mijnoverheid-wonen-ux-design.md`
   in place: change the page sections, move answered items out of "Open questions", and raise
   the iteration number in the status line. A new spec file is only made for a change of
   direction (for example after Logius's code conditions arrive).
4. **Plan.** Update the plan for the iteration. Done parts stay as history, ticked; new work
   is added as new parts or tasks, numbered on, in the format of the existing parts. A new plan
   file is only made together with a new spec file. Contract changes come first, then API, then
   pages.
5. **Build.** Start a Claude Code session in the repository. It reads `CLAUDE.md`, which
   points it to the current plan. Branch from `acc`, one pull request per part.
6. **Review on the preview.** Each pull request gets a preview site. Walk through the review
   checklist below.
7. **Merge and log.** After merge to `acc`, add the log entry. Promote to `main` when a
   version is worth showing outside the team, after cutting a release for it (see
   "Release").

## Release

Every promotion to `main` is a release, and each release gets a version number and an SBOM
per project (ICTU recommendation 10; see `SECURITY-PIPELINE.md`, "Release SBOM"). Cut it in
a small pull request into `acc` before the promotion:

1. **Branch from `acc`**, for example `chore/release-2026.11.0`.
2. **Choose the next version.** CalVer `YYYY.MM.patch`, with a zero-padded month: the next
   patch in the same month (`2026.11.0` → `2026.11.1`), or `.0` in a new month
   (`2026.12.0`). The first release moves the root from 1.0.0 to CalVer.
3. **Set it by hand in the root only**: `version` in `package.json`, and in
   `package-lock.json` both the top-level `version` and `packages[""].version`. Never
   `npm version`: it coerces the number to strict SemVer and writes `2026.08.3` as
   `2026.8.3`. Leave `api/` alone: its version is the API contract version (1.7.0 today),
   which the `API-Version` header sends and `npm run test:api` ties to `api/openapi.yaml`'s
   `info.version`. It follows its own SemVer policy (`api/README.md`, "Versiebeleid") and
   moves only with a change to the contract. The header shows the root's version.
4. **Write and check the SBOMs**, with the Node from `.nvmrc`:

   ```bash
   npm run sbom
   npm run sbom:check
   ```

   This regenerates both SBOMs: `docs/sbom/property-dashboard-<version>.cdx.json` and
   `api/docs/sbom/lvg-api-<contract version>.cdx.json`. If `api/package-lock.json` has moved
   since the api file was written, the pull request changes that file and the strict check
   covers it; when the contract version has moved, the api SBOM gets a new file name. The npm must be the one bundled with the Node
   that `sbom.yml` pins (npm 11.19.1 with Node 24.22.2, the same as `.nvmrc` today): a
   different npm can write a different document from the same lockfile, and the strict check
   on the pull request then fails. Run `npm run sbom:check` again after anything that can move
   a lockfile before the commit, such as a rebase.

5. **Open one pull request into `acc`** with the version change and the SBOMs.
   `release-sbom` runs the strict check for each SBOM the pull request adds or changes. The
   owner merges it.
6. **Promote `acc` to `main`** by pull request as usual. On `main`, `release-sbom` checks that
   both SBOMs for the version exist. A red `release-sbom` on the promotion pull request means a
   lockfile moved on `acc` after the release was cut; it is not a blocker (the check is not
   required), and the next release regenerates the SBOM.

After the deploy, the yellow header on the acceptance site, and after the promotion on the
stable release, reads `v<version> · build <sha> · #<run>`.

## Local setup

Prerequisites: Node.js as in `.nvmrc` with npm 11.10 or newer; a local Operaton on
`http://localhost:8081` with `bereken_isolatie_opties` deployed.

```bash
npm ci
npm ci --prefix api
npm run dev
```

Deploy the decision to local Operaton once, and again after every change in `dmn/`:

```bash
bash scripts/deploy-dmn-local.sh
```

To run the Playwright walkthroughs (from Part 2), install the browser once and run them
against a production build served by `vite preview` on port 4173, which also serves the API and
sends the same CSP as Azure:

```bash
npx playwright install chromium
npm run test:e2e
```

The app runs on http://localhost:5173 and opens at `/nl/wonen`. The dev server also serves
the LVG API on `/api/v1/...` through `vite/lvgApiPlugin.js`; no Azure tooling is needed.

Settings for local development go in `.env.local` (never committed):

| Variable            | Default                             | Purpose                                 |
| ------------------- | ----------------------------------- | --------------------------------------- |
| `OPERATON_BASE_URL` | `http://localhost:8081/engine-rest` | Operaton used by the API                |
| `OPERATON_USER`     | `demo`                              | Local Operaton login, server side only  |
| `OPERATON_PASSWORD` | `demo`                              | Local Operaton login, server side only  |
| `LVG_SCENARIOS`     | `on`                                | Lets the scenario switch reach the API  |
| `VITE_FRAME`        | (on)                                | `off` builds without the stand-in frame |

To use the public Operaton instead of a local one, set
`OPERATON_BASE_URL=https://operaton.open-regels.nl/engine-rest` and leave the login empty.

### Feedback in the test band (acc only)

The `Feedback` button in the yellow band exists on the acceptance site only. A tester's message
goes to the API (`POST /api/v1/feedback`), which creates an issue in the GitLab project
`showcases/lvg` with the labels `Feedback` and `acc`, and uploads up to five screenshots as
attachments. The tester first ticks an ALTCHA check, and the API refuses more than 10 messages in
15 minutes from one address. Previews of pull requests into `acc` post too, labelled `acc`.
The settings are in `api/README.md` ("Feedback (acc only)"); the owner sets them on the acceptance
Static Web App, and the label `Feedback` must exist in `showcases/lvg`.

To see the form locally, put this in `.env.local` and restart the dev server:

```
VITE_FEEDBACK=aan
LVG_OMGEVING=lokaal
ALTCHA_HMAC_KEY=any-long-test-string
```

`VITE_FEEDBACK=aan` shows the button, `LVG_OMGEVING=lokaal` lets the API answer, and
`ALTCHA_HMAC_KEY` lets the check run. Locally, sending always ends in the error "Probeer het
later opnieuw." (503) after the check, by design: the dev and preview API is given only the
`OPERATON_`, `LVG_` and `ALTCHA_` settings, never `GITLAB_`, so it never posts to GitLab, even
with a `GITLAB_TOKEN` in `.env.local`. `npm run test:e2e` builds with the form and expects that
error.

### Checking against the real Azure Functions runtime (optional)

The Vite plugin runs the same core handlers as Azure, but not the Azure runtime itself. To
check the adapter, use the Static Web Apps CLI with Azure Functions Core Tools installed:

```bash
npm run build
npx @azure/static-web-apps-cli start dist --api-location api
```

The site then runs on http://localhost:4280. The Azure runtime reads its settings from the
process, not from `.env.local`, and the API uses the local Operaton only on the Vite dev
server. Set `OPERATON_BASE_URL` in the shell (and `OPERATON_USER`/`OPERATON_PASSWORD` for the
local engine), or the advice shows as unavailable.

## Scenarios

The band of the stand-in frame has a scenario switch. It sends `X-LVG-Scenario` to the API,
which honours it only when `LVG_SCENARIOS=on`. That app setting is on for both sites (acceptance
and, since 20 November 2026, the stable release), for previews and locally. The default is
`een-woning`, also where the API ignores the header. The choice holds for the browser tab; a new tab starts
with the default. `TOON_SCENARIO_KEUZE` in `src/frame/StandInFrame.tsx` hides the switch when set
to `false`.

| Scenario        | What you see                                                      | Use it to check                         |
| --------------- | ----------------------------------------------------------------- | --------------------------------------- |
| `drie-woningen` | The list with three properties, each with its own roof and advice | The list, all detail pages, Dakisolatie |
| `een-woning`    | Koopwoningen goes straight to Voorbeeldlaan 73 B                  | The direct redirect and Back behaviour  |
| `geen-woning`   | The empty list message                                            | The empty state                         |

`?kader=uit` in any URL shows the content without the stand-in frame: what Logius receives.

To add a scenario, add it to `api/src/mock/scenarios.js`, list it in the switch, and add a
row here.

### A sandbox per browser tab

Each browser tab has its own sandbox (Task 30a): the API client creates a random id on the
first request, keeps it in `sessionStorage` (`lvg-sessie`) and sends it as `X-LVG-Sessie`. The
API keeps the consents given and withdrawn per session and scenario, so testers and demo
visitors never see each other's changes. `Opnieuw beginnen` in the band starts a new session:
the four history consents are back as delivered, the tab's own consents are gone, and the page
goes to Wonen. A new tab, or a private window, starts its own session. Every Playwright test
has its own browser context, so its own session. Requests without the header (`curl`,
contract tests) share one sandbox.

## Checks

| Command                 | What it checks                                                                  |
| ----------------------- | ------------------------------------------------------------------------------- |
| `npm test`              | Front-end tests, including axe on every component and page                      |
| `npm run typecheck`     | TypeScript, strict (from Part 2)                                                |
| `npm run test:e2e`      | Playwright walkthroughs with axe and CSP checks (from Part 2)                   |
| `npm run test:api`      | API tests, including every response against the contract                        |
| `npm run lint:contract` | `api/openapi.yaml` against the API Design Rules                                 |
| `npm run lint`          | ESLint without warnings; pages do not import the frame; only `src/api/` fetches |
| `npm run check-format`  | Prettier                                                                        |
| `npm run build`         | Production build                                                                |
| `npm run check-bundle`  | No Operaton URL, `localhost:8081` or `demo:demo` in `dist/`                     |

The pre-push hook and both deploy workflows run them, except `test:e2e`: the workflows run it,
the pre-push hook does not, and the owner runs it locally before a pull request. The ADR ruleset is vendored in
`api/.spectral.yaml`; refresh it from `https://static.developer.overheid.nl/adr/ruleset.yaml`
at the start of each iteration and note the date in its first line. developer.overheid.nl is
moving its tooling; if it publishes a successor to the Spectral ruleset, record the switch in
the log.

## Review checklist for a preview

Walk through each changed page:

- [ ] Compare desktop (1440 px) and mobile (375 px) with the Figma export.
- [ ] Repeat with `?kader=uit`: the content must look the same.
- [ ] Keep the browser console open: no Content Security Policy errors.
- [ ] Run the three scenarios.
- [ ] Use the keyboard only: every link and button can be reached, focus is visible, the H1
      gets focus after navigation.
- [ ] Check one page with a screen reader (NVDA on Windows): title, headings, the energy
      label, and the consent checkbox explanation.
- [ ] Zoom to 200 %: nothing is cut off.
- [ ] Complete Dakisolatie → aannemer → toestemming → gegeven.
- [ ] Note every difference from the design in the log, with the page and width.
- [ ] After the merge to `acc`, check the link preview of https://acc.lvg.open-regels.nl/ with
      the LinkedIn Post Inspector (`og-image-acc.png`); after the merge to `main`, of
      https://lvg.open-regels.nl/ (`og-image-prod.png`). Previews of pull requests use the
      acceptance card, because their build has the acceptance `VITE_SITE_URL`.

## Rules that do not change between iterations

- The front-end holds no business rules. If a page needs a decision, the API delivers it.
  If the API cannot, that is a design question to solve before building (Logius conditions,
  section 7.4.1).
- Contract first: a field a page needs is added to `api/openapi.yaml`, with an example, before
  it is used. The zod schema in `src/api/schemas.ts` follows in the same pull request.
- Only `src/api/` fetches. Pages get data from loaders; UI components get data and text as
  props.
- The strict CSP is not relaxed. A page that needs `unsafe-inline` or `unsafe-eval` is changed,
  not the policy (Logius code conditions, 12.1).
- No personal data in URLs, logs or browser storage.
- Copy in the interface is Dutch, B1. Everything else is English.
- Ask before every commit. No Claude attribution in commits, pull requests, issues, comments
  or files. No bypassed hooks.

## Waiting on others

| Item                                                                  | From        | Blocks                                                      |
| --------------------------------------------------------------------- | ----------- | ----------------------------------------------------------- |
| Logius intake: citizen identity, authentication, namespace, AI policy | Logius      | The connection and the port (#37); spec open questions 8–10 |
| Editor access to the Figma file for steven.gort@ictu.nl               | Jan (G&B)   | Reading frames directly                                     |
| Copy for placeholders, FAQ and info buttons                           | G&B         | Final copy                                                  |
| Answers to the spec's open questions                                  | G&B, Logius | See the spec                                                |
| A persistent consent store (Azure Table Storage), #56                 | Owner       | Consents that survive a restart (spec open question 13)     |
| Copy for consent statuses, the log and the AVG text                   | G&B, DvTP   | Final copy for Beheer gegevens (spec open question 15)      |
| Confirmed saving assumptions (degree days, kWh per m³, gas price)     | G&B         | Final amounts; sandbox values for now (spec question 7)     |

## Iteration log

Newest first. One entry per iteration: date, input, what was built, differences found,
decisions.

### Iteration 2 — started 19 November 2026

- **Input:** Logius "Aansluitvoorwaarden MijnOverheid (code)" v34 and "Authenticatie tussen de
  MijnOverheid frontend en backend" v2, both of 11 November 2026 and status CONCEPT; the
  databron conditions v15 of the same date (text unchanged). Stored as text in the LVG
  claude.ai project under `logius/`. The build team's hand-over of Part 1.
- **What the new conditions change:** MijnOverheid extensions are Nx libraries in one Next.js
  codebase (SSR, App Router), in strict TypeScript, on `@mijnoverheid/ui` and LUX tokens, with
  SCSS modules, zod validation, Jest and Playwright, Storybook, feature toggles, no CSP
  changes, and authentication through the platform's session. Logius does not yet allow AI use
  for its code.
- **Decisions:** iteration 2 finishes on the current stack; the port is issue #37. In scope now:
  LUX, strict TypeScript, SCSS modules, zod, Next.js-style layering, Playwright with axe, a
  strict CSP, a version policy and examples in the contract, and all of #35. Citizen identity
  stays an open question for the Logius intake. See the spec, "Iteration 2".
- **Plan:** Part 1b (Tasks 11–14), Part 2 (Tasks 15–23) and Part 3 (Tasks 24–27) of
  `docs/superpowers/plans/2026-11-19-mijnoverheid-wonen.md`.
- **Part 2 shipped:** #44 merged into `acc` and promoted to `main` in #46 on 20 November 2026:
  Wonen, Koopwoningen, the property summary and its Kadaster, WOZ and energy label pages, API
  1.4.0, and the stand-in frame after `koopwoningen - desktop.pdf`. The owner's walkthrough of
  the preview, on desktop and at 375 px, found no differences left after these changes.
- **Differences from design, decided in the walkthrough:** the design's "English" at the top
  right of the header is left out (an error in the design); the side menu has one row height
  for every item, where the design's groups vary; the scenario switch is visible on both sites,
  and a scenario change goes to Koopwoningen. Recorded in the plan under Task 23.
- **Stable release:** `LVG_SCENARIOS=on` is set on the stable Static Web App, so the switch
  works there too (owner, 20 November 2026).
- **Part 2b shipped:** social cards (Task 23a); the link-preview check (Step 7) is still open.
- **Part 3 designed (1 December 2026):** spec sections 7 and 8 and "Part 3, 1 December 2026";
  DMN version 23 (saving from heat loss, ISDE 2026 subsidy, the cheapest option with subsidy is
  recommended), consent texts from the API (1.5.0), and the old page removed. Plan: Tasks
  23b, 23c and 24–27.
- **Part 3 shipped to `acc`:** #53 merged on 1 December 2026: DMN version 23 (also on
  `operaton.open-regels.nl`), API 1.5.0, Dakisolatie, the consent steps 8a to 8c, and the old
  page removed. Differences from the design, decided while building: payback with one decimal
  (`17,1 jaar`), `Geen besparing` when an option saves nothing, the column header `Isoleren
tot`, and 8b restyled after wireframe 2b when the first build followed only the spec's text.
  Recorded under Tasks 23b to 26.
- **Review after Part 3 (1 December 2026):** the deployed pages compared with the wireframes
  and the spec, on desktop and at 375 px. 8c did not follow wireframe 2c; 8b was cramped on
  mobile and its duration did not follow 2b; Dakisolatie had a doubled heading above the table,
  wrapping column headers, a long mobile list and a distant info button. All taken up in Part 4,
  Task 28.
- **Part 4 designed (1 December 2026):** Beheer gegevens as one page for all consents (no
  tabs), a fixed mock history plus memory, withdrawing through a confirmation page, the log and
  a CSV export (no PDF), and the design fixes. Spec "Part 4, 1 December 2026" and section 10;
  reference designs in `docs/designs/part-4/`; plan Tasks 28 to 31.
- **Part 4 shipped to `acc`:** #57 merged on 1 December 2026: the design fixes to Dakisolatie
  and the consent steps (Task 28), API 1.6.0 with the consent overview, its CSV, withdrawal
  and the log (Task 29), and Beheer gegevens: the overview, the detail, the withdrawal
  confirmation and the withdrawn page with the AVG box (Task 30), reached from a fourth card on
  Wonen, the property page and 8c. Differences from the reference designs, kept: at 375 px the
  download button's label wraps to two lines (LUX's 18 px label does not fit the column); the
  AVG box heading stays in the text colour (no LUX dark yellow reaches 4.5:1 on the box); a link
  on the grey page background uses LUX's dark blue, as the brand blue reaches only 4.35:1 there.
  Recorded under Task 30.
- **A sandbox per browser tab (Task 30a):** after Part 4 reached `acc` the owner found that
  consents given and withdrawn were shared by every visitor of an instance. #58 merged on
  1 December 2026: API 1.7.0 keeps them per browser tab (`X-LVG-Sessie`) and scenario, and
  `Opnieuw beginnen` in the band starts over. The owner confirmed it on `acc` the same day.
- **Review after Part 4 (1 December 2026):** the owner walked the preview of #57 and checked
  #58 on `acc`; no findings left.
- **Release 2026.12.0 cut on `acc` (2 December 2026):** Parts 3 and 4 and API 1.7.0, after the
  owner's acceptance test on the preview of #32 (Vite 8.3.8). That test found that only
  Voorbeeldlaan 73 B offered the roof insulation advice with `Drie woningen`; #62 (Task 30b)
  gave the other two properties a roof.
- **Next:** the promotion of 2026.12.0 to `main`, when the owner says so (Task 31, Step 3).
  Task 23a Step 7 follows on `main`.
- **Built:** Parts 1b to 4 (Tasks 11 to 30b), on `acc` since 1 December 2026; `main` has Parts
  1b to 2b.

### Iteration 1 — started 19 November 2026

- **Input:** the October 2026 UX deck; Figma exports of 19 November 2026 (desktop landing
  page missing); Logius conditions for data sources v15; consent wireframes.
- **Decisions:** see the spec, "Decisions made on 19 November 2026". Also: `Koopwoningen` is
  the list name; rental is out of scope; the DMN gets an `aanbevolen` output, deployed to
  local Operaton only; implementation runs in a separate Claude Code session.
- **Plan:** Parts 0 and 1 of `docs/superpowers/plans/2026-11-19-mijnoverheid-wonen.md`.
- **DMN:** the patched `bereken_isolatie_opties`, with `aanbevolen`, was deployed to
  `operaton.open-regels.nl` as version 22 on 19 November 2026, and locally as version 2.
- **Built (Part 1, merged to `acc` and `main` on 19 November 2026, #34):** the LVG API in
  `api/`: an OpenAPI 3.0.3 contract with 11 operations and no errors against the vendored ADR
  ruleset; core handling; mock registers for three properties with opaque ids; three
  scenarios; resources for Wonen, Koopwoningen, Woning, Kadaster, WOZ, Energielabel,
  Dakisolatie, contractors and a mocked consent. Operaton is called only from the API. One
  Azure Functions v4 function on Node 22 as SWA managed functions; a Vite plugin serves the
  same handler in development. CI checks the contract, tests the API on Node 22.23.4, checks
  the bundle, and audits both installs. Live at `acc.lvg.open-regels.nl/api/v1/...` and
  `lvg.open-regels.nl/api/v1/...`. The old page is unchanged.
- **Decisions while building:** recorded in the spec ("While building Part 1") and under the
  plan's tasks. Eight minor review findings became #35.
- **Pages:** not built in iteration 1; they moved to iteration 2.
