# MijnOverheid Wonen: UX design and front-end architecture

Date: 19 November 2026
Status: iteration 2. Reviewed with the owner on 19 November 2026. Brought in line with the code
on `acc` and `main` on 9 December 2026: `acc` runs release 2026.12.0 (Parts 1b to 4, API 1.7.0,
DMN version 23, a sandbox per browser tab, feedback from the test band), `main` still runs
release 2026.11.0 (Parts 1b to 2b, API 1.4.0) until the owner promotes 2026.12.0. Iteration 1
delivered the LVG API (plan Part 1); iteration 2 adds Logius's code and authentication
conditions of 11 November 2026, the pages (Parts 1b, 2, 2b), roof insulation and consent
(Part 3), and Beheer gegevens with design fixes (Part 4). The repository moved from
`sgort/lvg` to `open-regels/lvg` on 5 December 2026; older specs and plans keep the old name as
a record.

| Site                                                     | Branch | Release   | What it shows                                                                                                                                                                                                                              |
| -------------------------------------------------------- | ------ | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [acc.lvg.open-regels.nl](https://acc.lvg.open-regels.nl) | `acc`  | 2026.12.0 | All pages of sections 1 to 10; API 1.7.0; `Opnieuw beginnen` and `Feedback` in the band (feedback: `2026-12-05-feedback-design.md`)                                                                                                        |
| [lvg.open-regels.nl](https://lvg.open-regels.nl)         | `main` | 2026.11.0 | Sections 1 to 6 and 9 (Wonen to Energielabel, the shared pages); API 1.4.0. The Dakisolatie and consent routes show "Nog niet beschikbaar"; Beheer gegevens does not exist yet; the old page's code is still in the repository, not routed |

Replaces: the non-goals of `2026-11-18-frontend-foundation-design.md` (no redesign, router,
design system or backend). Its services, hooks, tests and build footer carry over.

## Intent

LVG delivers the "Wonen" content pages for MijnOverheid: the pages a homeowner sees after
DigiD login under the Wonen tab. Logius publishes them. This spec turns the G&B designs into
working pages and adds the one working user story that runs from start to finish: **roof
insulation advice from the Operaton decision `bereken_isolatie_opties`, followed by sharing
data with a contractor through a consent step.** Every other part uses mock data until real
sources are connected.

The functional design for Logius (`Template FO MijnOverheid`) and the connection paperwork
come later, after several iterations of this design have stabilised. This spec is written so
the functional design can be derived from it: each page lists its elements, sources and
states.

Iteration 2 keeps the stack of iteration 1 (React, Vite, React Router) for this prototype. The
port to the MijnOverheid codebase (Next.js, Nx, `@mijnoverheid/ui`) is tracked in issue #37.
Changes that cost little now and shorten that port are in scope: LUX instead of Rijkshuisstijl
Community, strict TypeScript, SCSS modules, response validation with zod, and a strict CSP.

## Sources

| Source                                                                                                     | Location                                                                                          |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| UX deck, October 2026 (six content pages, notes per page)                                                  | `202610_UX_Ontwerp_MijnOverheid.pdf` (supplied by the owner, not in the repository)               |
| Figma exports, desktop and mobile per page                                                                 | `docs/LVG - Wonen - MijnOverheid - Web - G&B/`                                                    |
| Figma file (access pending; see open questions)                                                            | `figma.com/design/CoQvDG2knkwLCPafpMqiy8`                                                         |
| Logius connection conditions for data sources, v15                                                         | `Aansluitvoorwaarden MijnOverheid (databron)`, 11 November 2026 (text unchanged since 21 October) |
| Logius connection conditions for front-end code, v34                                                       | `Aansluitvoorwaarden MijnOverheid (code)`, 11 November 2026, status CONCEPT                       |
| Logius authentication between front-end and backend, v2                                                    | `Authenticatie tussen de MijnOverheid frontend en backend`, 11 November 2026, status CONCEPT      |
| The Logius documents as text (code, databron, authentication, frontend strategy, collaboration frameworks) | LVG claude.ai project, `logius/`                                                                  |
| The contract as built                                                                                      | `api/openapi.yaml`, `dmn/README.md`, `SECURITY-PIPELINE.md` ("The LVG API")                       |
| Follow-up issues                                                                                           | #35 (minor API findings, fixed in plan Part 1b), #37 (port to the MijnOverheid stack)             |
| Consent wireframes (DvTP, stelselfunctie S02)                                                              | `docs/Wireframes/toestemming-wireframes.html`, deployed at `toestemming.open-regels.nl`           |
| GBO global design                                                                                          | `https://ictu.github.io/GBO-GO/latest/`                                                           |
| The old roof insulation flow (removed on 1 December 2026, plan Task 26)                                    | git history only: `src/components/RoofInsulationModal.jsx`, `src/services/operatonService.js`     |
| Social card source                                                                                         | `docs/social/` (plan Task 23a)                                                                    |
| ISDE subsidy for roof insulation, 2026                                                                     | RVO: € 16,25 per m² for one measure; added insulation at least Rd 3,5 m²·K/W; 20 to 200 m²        |

The Figma exports lack a desktop version of the landing page ("Wonen"). Its desktop layout
comes from the deck, page 2.

## Decisions made on 19 November 2026

### Iteration 1

| Topic                      | Decision                                                                                                      |
| -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Who builds the front-end   | LVG delivers the code. Logius's "Aansluitvoorwaarden MijnOverheid (code)" also applies; it is not yet in hand |
| Business logic             | A thin LVG API returns outcomes. The front-end only presents them. The OpenAPI contract is written first      |
| API hosting                | Azure Static Web Apps managed Functions, in `api/` in this repository                                         |
| Roof insulation placement  | A "Verduurzamen" block on the Energielabel page links to a separate "Dakisolatie" page                        |
| Next step after the advice | Consent and contractor choice, following the consent wireframes (DvTP pattern), mocked                        |
| Frame around the content   | A stand-in MijnOverheid frame, clearly marked, that can be switched off                                       |
| Citizen simulation         | A development scenario switch: no property, one property, three properties. No login toggle                   |
| Old mock-ups               | `docs/Mock-up/` is removed                                                                                    |
| Styling                    | Superseded in iteration 2: LUX instead of Rijkshuisstijl Community. Tailwind is removed                       |
| Runbook                    | `docs/runbook.md`                                                                                             |
| List page name             | `Koopwoningen` (the desktop export's `Gebouwen` is outdated). Rental properties are out of scope              |
| DMN                        | In scope: the DMN moves into this repository and gets an `aanbevolen` output                                  |
| Who implements             | A separate Claude Code session, guided by `CLAUDE.md` and the plan. Part 0 is prepared in this session        |

### While building Part 1

Agreed with the owner during Tasks 1 to 10 and recorded in the plan; the contract as built is
leading.

- `WoningInLijst` has `adresMetPlaats` (`Straatnaam 23, Drechtstad`) for the list row.
- When Operaton fails, `getDakisolatie` answers 200 with `advies.status: niet-beschikbaar` and a
  `melding` (a `Probleem` with `burgerActie`), and offers no `deel-met-aannemer`.
- A consent request must name every required data set; otherwise 400. An unknown set or a
  duration that is not offered also gives 400. A consent is visible only to the simulated
  citizen who gave it.
- Consent references are `TS-YYYY-MMDD-NNNN`, numbered per day.
- Contractors, Dakisolatie and consent exist only for a property with building data; other
  properties give 404.
- `Accept-Language` is negotiated as HTTP prescribes: the request is accepted when Dutch is
  acceptable anywhere in the list (q above 0); 406 only when it is not. Answers are always Dutch.
- Copy and links still owed by G&B were first built as `{…}` placeholders; since 19 November
  2026 every placeholder is filled with mock content (see "Page designs"). Unknown link targets
  are still `#nog-niet-beschikbaar`.
- The demonstration property was a real house in Rotterdam. Since 19 November 2026 (#40) it is
  fictional: Voorbeeldlaan 73 B, 3000 SS Rotterdam, with a fictional BAG id, parcel and WOZ
  number; its values (WOZ € 317.000, 158 m², label C, 1990) are unchanged. The G&B design PDF
  for the WOZ page still shows the real address.
- The local Operaton login is only ever sent to the local Operaton.
- `check-bundle` was phased: `localhost:8081` and `demo:demo` first; `operaton.open-regels.nl`
  was added in Task 19, when the old page left the bundle.
- The patched DMN runs on `operaton.open-regels.nl` as version 22 (locally version 2), so
  deployed sites show the highlighted advice. Part 3 replaces it with version 23 (see "DMN").

### Iteration 2

| Topic                 | Decision                                                                                                                                      |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Stack                 | Iteration 2 finishes on React 18, Vite and React Router. The port to Next.js and Nx is issue #37                                              |
| Design system         | LUX (`@lux-design-system/components-react`, `design-tokens`, `font`), the NL Design System MijnOverheid uses                                  |
| Language              | Strict TypeScript for all new code in `src/`. `api/` stays JavaScript                                                                         |
| Styling               | SCSS modules per component. Global CSS only imports the LUX tokens and font, in one entry file                                                |
| Response validation   | Every API response is validated with a zod schema in `src/api/` before a page uses it                                                         |
| Layering              | Route loaders fetch data; UI components never call the API, never hold copy of their own, never read storage while rendering                  |
| Tests                 | Vitest for unit and component tests, with axe; Playwright with axe for the walkthroughs, in CI                                                |
| CSP                   | A strict Content Security Policy on both Static Web Apps, without `unsafe-inline` or `unsafe-eval`                                            |
| Contract deliverables | A version policy and an example for every response, in the contract                                                                           |
| Citizen identity      | Unchanged: an open question for the Logius intake. No security scheme is invented                                                             |
| Issue #35             | All eight findings are fixed before the pages (plan Part 1b)                                                                                  |
| Deferred to #37       | Storybook, feature toggles, SonarQube, Nx and `createApiClient`, SSR and server-side API calls, signed responses and the session cookie, Jest |

### While building Parts 1b, 2 and 2b

Agreed with the owner between 19 and 28 November 2026 and recorded under the plan's tasks. The
code is leading; the sections below describe it.

- **API 1.1.0 to 1.4.0** (`api/CHANGELOG.md`): examples for every response; `Advies` bound to its
  status; the contract readable in any language; FAQ (`veelgesteldeVragen`) on the property list
  (1.2.0) and the property summary (1.3.0), mock copy instead of placeholders (1.3.0); the
  default scenario `een-woning` (1.2.1); and `overzicht` (`lijst` or `direct`) on every `woning`
  reference (1.4.0), so pages leave the list out of the breadcrumb when it would redirect.
- **Mock content** replaces every `{…}` placeholder, in B1 Dutch, not reviewed by G&B or the
  source holders: API copy in `api/src/mock/teksten.js` and `veelgesteldeVragen.js`, front-end
  copy in the pages. `api/test/inhoud.test.js` fails on any `{…}` in a response.
- **Scenarios:** the default is one property (`een-woning`), in the API and the client. The
  switch is shown on both sites (`LVG_SCENARIOS=on` on acceptance and the stable release); a
  change goes to Koopwoningen.
- **CSP and LUX:** the LUX components inject their CSS at run time, which the strict CSP blocks;
  `vite/luxCssPlugin.js` moves it into a stylesheet during the build. `LuxAlert`'s icon adds a
  `<style>` element, so info boxes and errors use the local `Melding`. Unit tests fail on any
  `<style>` element.
- **Headings:** the H1 and card headings are native elements with LUX's `utrecht-heading-*`
  classes, because `LuxHeading` does not forward the ref that moving focus needs.
- **Font:** `@lux-design-system/font` ships no font files (the Rijksoverheid fonts are
  copyrighted), so no font is imported and the token stack falls back to a system font (#43).
- **Visual alignment with the Figma exports** (Task 22): the property summary's label scale is a
  data-list row; info buttons are a square "i" at the end of the row, opening a light blue box
  across the row; "Bekijk … ›" links are bold, in brand blue, chevron after the text, underlined
  on hover only, starting at the value column; card titles are dark and regular; sections are
  separated by space. The label tile and scale use dark letters on classes C to F for contrast.
- **Titles:** the tab title in `index.html` is `Mijn woning – Wonen in MijnOverheid (prototype)`;
  each page sets `[Paginatitel] - MijnOverheid`, with `ACC · ` or `LOCAL · ` in front on
  acceptance and local builds (`getDocumentTitle`).
- **Social cards** (Part 2b, Task 23a): a link-preview card per site, `public/og-image-prod.png`
  and `og-image-acc.png`, with meta tags written by `vite/socialMetaPlugin.js`; source in
  `docs/social/`.
- **Releases:** `package.json` carries a release number (`2026.11.0`); the API keeps its own
  contract version. The dependency register gate and release SBOM have their own spec
  (`2026-11-28-dependency-register-gate-design.md`).

### Part 3, 1 December 2026

| Topic                   | Decision                                                                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DMN recommendation text | Rewritten in B1, without the reference to colour and with a decimal comma (owner)                                                                       |
| DMN amounts             | Fixed in Part 3: the annual saving follows the reduced heat loss, the subsidy follows ISDE (owner). Open question 7 is answered                         |
| Recommended option      | The cheapest option that qualifies for ISDE: the lowest target whose added insulation reaches Rd 3,5. If none qualifies, nothing is recommended (owner) |
| Consent texts           | The short summary and the legal text come from the API (`toestemmingstekst`, API 1.5.0), mock copy in `api/src/mock/teksten.js` (owner)                 |
| Optional data sets      | A checkbox per optional set (`Delen`) instead of an on/off switch: LUX has a checkbox and no switch, and a checkbox reads plainly in a screen reader    |
| Options on mobile       | The comparison is a table from 768 px and a stacked list per option below it                                                                            |
| DMN deployment          | The build deploys version 23 to local Operaton; the owner deploys it to `operaton.open-regels.nl` before Part 3 merges into `acc`                       |

### While building Part 3

Agreed with the owner on 1 December 2026 and recorded under the plan's Tasks 23b to 26 (pull
request #53). The code is leading; sections 7 and 8 describe it.

- **DMN version 23** is deployed to local Operaton and, by the owner, to
  `operaton.open-regels.nl`. The payback divides the cost after subsidy by the saving as shown,
  so R 3,0 gives 8,7 jaar and R 8,0 17,1 jaar.
- **API 1.5.0:** `Aannemer.toestemmingstekst`, the new assumptions in `uitgangspunten`, and a
  nullable `terugverdientijdJaar` (an option that saves nothing has no payback). The legal
  text's paragraphs are separated by a blank line. `api/package.json` follows the contract
  version.
- **Dakisolatie:** an option without a payback shows `Geen besparing`; the page rounds
  nothing, so the payback keeps its decimal (`17,1 jaar`). The column of targets is headed
  `Isoleren tot`. `KnopLink` is a router link with LUX's button classes.
- **Consent steps:** 8b follows the layout of wireframe 2b (one card, a shaded summary,
  numbered steps, compact data-set blocks with chips, the legal text behind a link-style
  button, a dashed line before the read checkbox and the buttons). The optional sets' `Delen`
  boxes are `LuxCheckbox` in LUX's form-field markup, because `LuxFormFieldCheckbox` puts
  `name` on its wrapper; the box's accessible name includes the set's name.
- **Breadcrumbs** of the new pages run through Energielabel and Dakisolatie. A consent the API
  does not know shows a `toestemming` variant of the not-found page.
- **Removed:** the single-page dashboard, its hooks and services, `lucide-react`, and the
  ESLint block for `.jsx` (Task 26).

### Part 4, 1 December 2026

Designed with the owner after Part 3 shipped to `acc`. Built in one branch and one pull request
(plan Part 4).

| Topic                    | Decision                                                                                                                                                                                              |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Place of Beheer gegevens | One page for all of the citizen's consents, across properties: `/nl/wonen/beheer-gegevens`. The wireframe's tabs (Download, Delen, Bekijk en wijzig toegang) are left out: nothing stands behind them |
| Consent store            | A fixed mock history per scenario, plus the session's own consents and withdrawals in the API's memory. A persistent store (Azure Table Storage) is issue #56, an owner decision outside the plan     |
| Withdrawing              | A separate confirmation page, no dialog: detail → `…/intrekken` → `…/ingetrokken`                                                                                                                     |
| Log and export           | The log of data use per consent (FR-31) and a CSV download of the overview (FR-20). No PDF: the browser's print to PDF covers it                                                                      |
| Status names             | `Actief · nog niet opgehaald`, `Opgehaald · nog geldig`, `Verlopen`, `Ingetrokken`, as text in a tag. The wireframe's `Geannuleerd` becomes `Ingetrokken`, the word the pages use for the action (B1) |
| Design fixes to Part 3   | All points of the review of 1 December 2026, as Task 28, before the new pages (section 7, section 8 and "Design fixes")                                                                               |
| Duration on 8b           | The default as one line with an `Aanpassen` button that opens the choices, as in wireframe 2b. Without script, and after a 400, the choices are open                                                  |
| 8c                       | Restyled after wireframe 2c; its `Beheer gegevens` link now leads to the overview                                                                                                                     |

## Goals

- All seven content pages and the consent steps work in the browser on `acc`, desktop and
  mobile, with mock data where no source exists.
- The roof insulation advice is calculated by Operaton on every visit, through the LVG API.
- The front-end holds no business rules: no thresholds, cost figures, target values,
  calculations or status derivations. It formats and lays out what the API returns.
- The API contract passes the API Design Rules linter and meets section 7.4 of the Logius
  conditions, so the later connection to MijnOverheid needs no redesign.
- The pages meet WCAG 2.2 AA, use B1 Dutch, and use LUX components and tokens.
- A newcomer can run, change and deploy the whole thing from `README.md` and `docs/runbook.md`.

## Non-goals

- Real data sources (BAG, BRK, LV WOZ, EP-online, ISDE), real DigiD, real consent registry.
- The rental path ("Ik ben huurder") and "Berichten over uw Buurt" content. Consent
  management ("Beheer gegevens", wireframes 1a–1c) was a non-goal until Part 4 took it in.
- English or other languages. Only the plumbing for language is built (see Logius conditions).
- The real MijnOverheid frame, menus or navigation. The stand-in frame is not delivered.
- The functional design document and the Logius connection paperwork.

## Anti-goals

This iteration has failed, even if every check is green, if:

- any cost figure, target R-value, threshold or status rule is in `src/`;
- the browser calls Operaton, or Operaton credentials or `localhost:8081` reach the bundle;
- a URL, log line or browser storage holds an address, BSN or other personal data;
- the roof insulation story cannot be completed against local Operaton and on the preview;
- removing the stand-in frame changes anything in the content pages;
- a page only works with `unsafe-inline` or `unsafe-eval` in the CSP.

## What the Logius conditions mean here

| Condition (section)                                  | Consequence in this design                                                                                                                                       |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Front-end holds no business logic (5, 7.4, 7.4.1)    | Cost parameters, target R-values, the recommended option, validity and allowed actions all come from the API. `insulationParams.js` moves to `api/`              |
| Deliver a status, not two dates (7.4.1)              | Energy label validity comes as `status` plus dates for display. The front-end never compares dates                                                               |
| Deliver the result of a calculation (7.4.1)          | The API returns final, rounded amounts per option, including cost per m². No arithmetic in the front-end                                                         |
| Deliver the allowed actions (7.4.1)                  | Each resource carries `acties`: links the page may offer (for example "bekijk-dakisolatie", "deel-met-aannemer")                                                 |
| On error, say what the citizen can do (7.4.1)        | Errors use `application/problem+json` with an extra `burgerActie` text, shown as is                                                                              |
| REST, ADR, JSON, UTF-8, OAS 3.x (7.4)                | `/api/v1/...`, `openapi.json` served by the API, ADR linter in CI                                                                                                |
| `Accept-Language` / `Content-Language` (7.4.2)       | Every request sends `Accept-Language: nl`. The API negotiates as HTTP does, answers with `Content-Language: nl`, and gives 406 only when Dutch is not acceptable |
| Language segment in the MijnOverheid URL (7.4.2)     | Routes start with `/nl/`                                                                                                                                         |
| Semantic versioning, version info (7.4.2)            | `info.version`, an `API-Version` header, and a version policy in the contract (see LVG API)                                                                      |
| Example requests and responses (7.4.2)               | One example per response in the contract, checked against its schema in the API tests                                                                            |
| Authentication, IP allowlisting, SLA (7.2, 7.3, 7.5) | Not in this iteration. Recorded for the connection phase and open question 8                                                                                     |

The code conditions (v34) and the authentication document (v2) add these. Sections refer to the
code conditions unless stated otherwise.

| Condition (section)                                                      | Consequence in this design                                                                                      |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| One Next.js codebase, Nx library per extension (6.1–6.5)                 | Not in iteration 2; issue #37. Pages are built so they map onto the page, feature and UI-component layers       |
| No business logic; client validation only as feedback (6.3)              | Unchanged rule. The consent form may flag a missing choice at once; the API's 400 stays the authoritative check |
| Conditional display on decisions the API delivered (6.3)                 | Allowed: pages show or hide blocks on `acties`, `status` and `weergave`, never on raw data                      |
| No browser-only APIs during server rendering (6.4)                       | Browser storage is read only in event handlers and loaders, never while rendering                               |
| Routes: language segment, lowercase, kebab-case, no trailing slash (8.2) | The route table already complies. Multi-step flows map onto the platform's `(wizard)` route group later         |
| Platform protects routes; no own auth flow (8.3)                         | No login or route guard in the content pages. The stand-in frame shows a fake user only                         |
| NL Design System as LUX; tokens; no external UI libraries (9.1)          | LUX components and tokens. Missing components are local, on LUX tokens, built so LUX could take them over       |
| SCSS modules, no global CSS, no styled-components (9.2)                  | SCSS modules. The one global file imports tokens and font                                                       |
| WCAG 2.2 AA; automated and manual checks (9.3)                           | axe in component tests and in Playwright; manual keyboard and screen reader review per the runbook              |
| One API client layer; no fetch in UI components; zod (10.1)              | `src/api/` is the only module that fetches, and validates every response with zod                               |
| Contract stability (10.4)                                                | The version policy: breaking changes only in a new major version, with an overlap period                        |
| Strict TypeScript, ESLint without warnings, npm (11)                     | Strict TypeScript in `src/`; `eslint --max-warnings 0`; npm with lockfiles, as today                            |
| No CSP changes (12.1)                                                    | A strict CSP on our own sites, so a page that needs an exception fails here first                               |
| No tokens or personal data in browser storage or URLs (12.2)             | Unchanged rule. Only the scenario name is kept in `sessionStorage`, and only by the stand-in frame              |
| No own logging, monitoring or analytics (13)                             | The front-end logs nothing and loads no analytics                                                               |
| AI policy (14.3)                                                         | AI use for Logius code is currently not allowed; the policy for partners is open (open question 9)              |
| Session cookie, server-side calls, signed responses (authentication v2)  | MijnOverheid's backend calls sources server-to-server. How it identifies the citizen to LVG is open question 8  |

## Information architecture

Routes are relative to a configurable base path, so MijnOverheid can mount them under its own
URL. `:woningId` is an opaque identifier from the API, never an address or a BAG id that
reveals one.

| Route                                                       | Page                      | Breadcrumb (desktop)                  | Back link (mobile) | API resource                               |
| ----------------------------------------------------------- | ------------------------- | ------------------------------------- | ------------------ | ------------------------------------------ |
| `/nl/wonen`                                                 | Wonen (landing)           | Home › Wonen                          | Home               | `GET /api/v1/wonen`                        |
| `/nl/wonen/koopwoningen`                                    | Koopwoningen (list)       | Home › Wonen › Koopwoningen           | Wonen              | `GET /api/v1/woningen`                     |
| `/nl/wonen/koopwoningen/:woningId`                          | Woning (summary)          | … › Koopwoningen › [adres]            | Koopwoningen       | `GET /api/v1/woningen/{id}`                |
| `/nl/wonen/koopwoningen/:woningId/kadaster`                 | Kadastrale gegevens       | … › [adres] › Kadaster                | [adres]            | `GET /api/v1/woningen/{id}/kadaster`       |
| `/nl/wonen/koopwoningen/:woningId/woz`                      | WOZ-gegevens              | … › [adres] › WOZ                     | [adres]            | `GET /api/v1/woningen/{id}/woz`            |
| `/nl/wonen/koopwoningen/:woningId/energielabel`             | Energielabel              | … › [adres] › Energielabel            | [adres]            | `GET /api/v1/woningen/{id}/energielabel`   |
| `/nl/wonen/koopwoningen/:woningId/energielabel/dakisolatie` | Dakisolatie (new)         | … › Energielabel › Dakisolatie        | Energielabel       | `GET /api/v1/woningen/{id}/dakisolatie`    |
| `…/dakisolatie/aannemer`                                    | Kies een aannemer (new)   | … › Dakisolatie › Aannemer kiezen     | Dakisolatie        | `GET /api/v1/woningen/{id}/aannemers`      |
| `…/dakisolatie/toestemming`                                 | Toestemming (new)         | … › Dakisolatie › Toestemming         | Aannemer kiezen    | `POST /api/v1/woningen/{id}/toestemmingen` |
| `…/dakisolatie/toestemming/:kenmerk`                        | Toestemming gegeven (new) | … › Dakisolatie › Toestemming gegeven | Dakisolatie        | `GET /api/v1/toestemmingen/{kenmerk}`      |
| `/nl/wonen/beheer-gegevens`                                 | Beheer gegevens (Part 4)  | Home › Wonen › Beheer gegevens        | Wonen              | `GET /api/v1/toestemmingen`                |
| `/nl/wonen/beheer-gegevens/:kenmerk`                        | Toestemming (detail)      | … › Beheer gegevens › [gedeeldMet]    | Beheer gegevens    | `GET /api/v1/toestemmingen/{kenmerk}`      |
| `/nl/wonen/beheer-gegevens/:kenmerk/intrekken`              | Toestemming intrekken     | … › [gedeeldMet] › Intrekken          | [gedeeldMet]       | `POST …/{kenmerk}/intrekking`              |
| `/nl/wonen/beheer-gegevens/:kenmerk/ingetrokken`            | Toestemming ingetrokken   | … › [gedeeldMet] › Ingetrokken        | Beheer gegevens    | `GET /api/v1/toestemmingen/{kenmerk}`      |
| `/nl/wonen/nog-niet-beschikbaar`                            | Nog niet beschikbaar      | Home › Wonen › Nog niet beschikbaar   | Wonen              | none                                       |
| any other path                                              | Pagina niet gevonden      | Home                                  | Home               | none                                       |

`[adres]` is the short address from the API (`Voorbeeldlaan 73 B`), never taken from the URL.
The breadcrumbs of the Part 3 pages run through Energielabel (`… › [adresKort] › Energielabel
› Dakisolatie › …`); the table abbreviates them. `:kenmerk` is the consent's reference
(`TS-2026-1201-0001`), which holds no personal data.

Every `woning` reference in the API carries `overzicht`. With `direct` (one property) the list
would redirect straight back, so the breadcrumb leaves Koopwoningen out and the property page's
back link leads to Wonen. The breadcrumb's Home step leads to "Nog niet beschikbaar", as
MijnOverheid's own home page is outside these pages. Links whose real target is unknown
(`#nog-niet-beschikbaar` in the API) lead to the same page.

An action's `href` in the API points at an API resource (for example
`/api/v1/woningen/w-7f3a/dakisolatie`), not at a page. The front-end maps each action `type` it
knows to its route in this table, and shows an action only when the API offers it. Actions with
an absolute `https` `href` (for example `meer-over-subsidie`) are external links and open as
such. An unknown action type is not shown.

The list page is named "Koopwoningen", as in the deck and the mobile export. The desktop export's
"Gebouwen" is outdated and is not used, in the title or in the breadcrumb.

## Shared patterns

These come from the Figma exports and apply to every page. Each maps to a LUX component where
one exists (`Lux` prefix in `@lux-design-system/components-react`). The others are local
components in `src/components/`, styled with SCSS modules on LUX tokens and written so LUX
could take them over.

| Pattern            | Design                                                                                                     | Component as built                                                           |
| ------------------ | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| Page title         | H1 under the breadcrumb (desktop) or back link (mobile); takes focus after navigation, without an outline  | `PageTitle` (native `h1` with `utrecht-heading-1`)                           |
| Breadcrumb         | Desktop only, from 768 px                                                                                  | `Breadcrumb` (`nav` with `ol`), inside `PageTitle`                           |
| Back link          | Mobile only: `‹ [parent]`                                                                                  | `LinkNaar` (LUX link with router navigation), inside `PageTitle`             |
| Content card       | White card with a light shadow; a dark, regular title; sections separated by space                         | `ContentCard`; sections `Sectie` (`src/features/woning/`)                    |
| Data list          | Label left (regular, small, subdued), value right on desktop; label above value on mobile                  | `DataList` (`dl`); rows without a value are left out                         |
| More link          | Bold `Bekijk … ›` in brand blue, chevron after the text, underlined on hover, from the value column        | `Koppeling` with `pijl`                                                      |
| Link               | A route, an external site or a download, resolved by the page                                              | `Koppeling` (`Doel`: `naar`, `extern`, `href`); `ApiLink` for API links      |
| Info button        | Square "i" at the end of the row; opens a light blue box with a small filled "i", as wide as the row       | `InfoToggle` (button with `aria-expanded`)                                   |
| Info box, error    | Light blue (info), green (ok) or red (error) box with an icon                                              | `Melding` (`info`, `ok`, `error`): LUX's alert classes, local icon (CSP)     |
| Download link      | Download icon plus underlined text with `(pdf)`                                                            | `ApiLink` with `download`                                                    |
| External link      | External-link icon plus underlined text                                                                    | `Koppeling` with `extern` (`LuxLink external`)                               |
| Contact card       | "Contactinformatie", organisation, website, e-mail                                                         | `ContactCard`                                                                |
| FAQ card           | "Veelgestelde vragen", three collapsed items, "Bekijk alle veelgestelde vragen ›"                          | `FaqCard` (`LuxAccordion` with a key per content, plus `Koppeling`)          |
| Address subtitle   | The full address as the card's level-2 heading; sections below it are level 3                              | `ContentCard` with `titel`                                                   |
| Energy label scale | Seven coloured blocks, A (dark green) to G (red); the active class larger with its letter; text equivalent | `EnergielabelSchaal`; the small tile in the list is `LabelTegel`             |
| Table              | Comparison of options (Dakisolatie)                                                                        | `Tabel` (`table` with `caption`, a header cell per row)                      |
| Forms              | Radio groups, checkboxes and buttons (consent steps, Part 3)                                               | `LuxFormFieldRadioGroup`, `LuxFormFieldCheckbox`, `LuxCheckbox`, `LuxButton` |
| Button link        | A link that looks like a LUX button: it navigates and submits nothing                                      | `KnopLink` (`primair`, `secundair`)                                          |
| Status tag         | A small rounded tag with the status as text, coloured per status (Part 4)                                  | `StatusLabel`                                                                |
| Chips              | The elements of a data set as small bordered tags (consent steps, Beheer gegevens)                         | part of `Gegevenssets`; `GegevensChips` from Part 4                          |
| Loading            | `Gegevens laden…`                                                                                          | `LoadState` (`aria-busy`)                                                    |

The red "Dit is een schets" text in the designs is a Figma marker and is not built.

Every page has three data states besides the filled one:

- **Loading:** the page title and breadcrumb render at once; the card shows `Gegevens laden…`
  with `aria-busy`.
- **Error:** `ErrorState`: a `Melding` (type `error`) with the API's `title` and `burgerActie`
  text, and a `Probeer opnieuw` button.
- **Not found (404):** the page "Deze woning is niet gevonden" with `Deze woning bestaat niet, of
staat niet op uw naam.` and `Naar Koopwoningen ›`.

## Page designs

Dutch copy is given as it appears. `[…]` marks values from the API.

Changed with the owner on 19 November 2026, so the first deployed version looks finished:
every `{…}` placeholder is filled with mock content, written for this sandbox in B1 Dutch and
not reviewed by G&B or the source holders. The API's mock copy is in
`api/src/mock/teksten.js` and `api/src/mock/veelgesteldeVragen.js` (API 1.3.0, which also gives
the property summary its FAQ); the stand-in frame has a fictional citizen and footer columns;
the aerial and street photos are drawn examples. The open questions about the real copy stand.
Links whose real target is unknown still lead to "Nog niet beschikbaar".

### 1. Wonen (landing)

From the deck, page 2, and `wonen - mobile.pdf`. Three cards in a grid: two columns on desktop,
one on mobile. Part 4 adds a fourth card (not in the design), so the grid is two by two.

| Card                    | Content                                                                                                                                                                            | Button                      | Target in this iteration                     |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | -------------------------------------------- |
| Berichten over uw Buurt | **Bron: Officiële Bekendmakingen** · U vindt hier berichten over vergunningen in uw buurt, zoals evenementen en bouwplannen. Ook vindt u de bekendmakingen van nieuwe regelgeving. | `Berichten over uw Buurt ›` | External link from the API (placeholder URL) |
| Ik ben woningeigenaar   | **Bron: LVG** · Bekijk de gegevens van uw koopwoning: de kadastrale gegevens, de WOZ-waarde en het energielabel. U ziet ook wat betere dakisolatie kost en oplevert.               | `Bekijk koopwoningen ›`     | Koopwoningen                                 |
| Ik ben huurder          | **Bron: LVG** · Huurt u een woning? Hier vindt u straks de gegevens over uw huurwoning en over huurtoeslag.                                                                        | `Bekijk huurwoningen ›`     | Page "Nog niet beschikbaar" (out of scope)   |
| Uw toestemmingen        | **Bron: LVG** · Bekijk aan welke bedrijven u toestemming hebt gegeven om gegevens over uw woning op te halen. U kunt een toestemming hier ook intrekken.                           | `Beheer gegevens ›`         | Beheer gegevens (Part 4, section 10)         |

The API decides which cards appear (`acties`). Following the deck note, the landing page stays
visible as long as there are separate pages for buyers and renters.

### 2. Koopwoningen (list)

From `koopwoningen - desktop.pdf` / `- mobile.pdf`.

- Title `Koopwoningen`. Card with `Hier ziet u de woningen die op uw naam staan in de
Basisregistratie Kadaster. Kies een woning om de gegevens te bekijken.` and the small bold
  heading `Uw gebouwen:`.
- One row per property, as a full-width link with a blue `›` chevron: `[adresMetPlaats]` on line
  1 (brand blue, no underline); on line 2 the small square label tile and `[soort], [bouwjaar]`
  in grey, for example `Koopwoning, 1994`. Rows are separated by very light lines.
- Followed by the FAQ card.

Behaviour, which the API decides through `weergave` (see API):

- One property: the API answers `weergave: "direct"`. The list's loader redirects to that
  property's page, so the list never renders and never enters the history.
- Several properties: the list.
- No properties: the card shows `U heeft geen koopwoning op uw naam staan.`, followed by the
  links the API offers in `acties`.

### 3. Woning (summary)

From `koopwoning detail - desktop.pdf` / `- mobile.pdf` and deck page 4. Title: `[adresKort]`.
One main card with four sections:

1. **Basisregistratie Adressen en Gebouwen (BAG):** Adres, Bouwjaar, Gebruiksdoel,
   Oppervlakte, Verblijfsobject.
2. **Kadastrale gegevens:** Kadastrale aanduiding, Kadastrale grootte. Link `Bekijk kadastrale
gegevens ›`.
3. **WOZ-gegevens:** WOZ-waarde, Waardepeildatum, each with an info button. Link `Bekijk
WOZ-gegevens ›`.
4. **Energielabel:** the label scale as a data-list row (one continuous bar), Opnamedatum. Link
   `Bekijk energielabel ›`.

From Part 4, below the main card: the action `beheer-gegevens` as `Beheer gegevens ›` with
`Bekijk aan welke bedrijven u gegevens over uw woningen hebt gegeven.` (section 10).

Followed by the FAQ card. A section whose source failed shows its own short error line
(`Deze gegevens zijn nu niet beschikbaar.`) while the other sections stay visible: the API
returns each section with its own `status`.

### 4. Kadastrale gegevens

From `koopwoning detail kadaster - desktop.pdf` and deck page 5. Source holder: Kadaster.

- Main card: the address subtitle, then:
  - **Kadastrale kaart:** the map image from the API (mock: `public/perceel-1560.png`) and, when
    the API sends one, its download link.
  - **Kadastrale gegevens:** Kadastrale aanduiding, Kadastrale grootte, Koopsom,
    Publiekrechtelijke beperkingen, Bebouwing as text; Beperkte rechten, Hypotheekbedrag,
    Hypotheekgever, Hypotheeknemer and Zakelijke rechten each as the link `Bestel bij het
Kadaster` to the (paid) Kadaster product.
  - **Eigenaarsinformatie:** `In Eigenaarsinformatie vindt u informatie over geregistreerde
objecten die op uw naam staan in de Basisregistratie Kadaster. U bent van deze objecten
de gerechtigde. Een uitgebreide toelichting op deze informatie vindt u op de webpagina van
het Kadaster.` ("Kadaster" is an external link.) Then `Download eigenaarsinformatie (pdf)`.
  - **Luchtfoto's** and **Panoramafoto's:** two accordions, both open by default as in the
    design, each with one drawn example image (`public/luchtfoto-voorbeeld.svg`,
    `public/panoramafoto-voorbeeld.svg`) with alt text.
- Contact card (Kadaster), FAQ card.

### 5. WOZ-gegevens

From `koopwoning detail woz - desktop.pdf` and deck page 6. Source holder: Ministry of
Finance / Kadaster (LV WOZ).

- Main card: the address subtitle, subheading **WOZ-gegevens**: WOZ-waarde, Waardepeildatum,
  Grondoppervlakte, WOZ-objectnummer, WOZ-objecttype, Taxatieverslag (download link
  `Taxatieverslag (pdf)`). Each row has an info button; its text comes from the API
  (`WOZ_UITLEG` in the mock).
- Contact card (the municipality or tax body; from the API), FAQ card.

### 6. Energielabel

From `koopwoning detail energielabel - desktop.pdf` and deck page 7. Source holder: RVO.

- Main card: the address subtitle, then:
  - `Energielabel van uw [woning|gebouw]`, the label scale, `Uw [woning|gebouw] heeft
energielabel [C]`, the download `Energielabel [klasse] [postcode] [huisnummer] (pdf)`.
  - `Opnamegegevens van uw [woning|gebouw]` / `(Op basis van deze gegevens is het energielabel
van uw [woning|gebouw] bepaald)`, download `Opnamegegevens (pdf)`.
  - Data list: Registratiedatum, Opnamedatum, Geldig tot, ISDE-gegevens (the external link
    `Bekijk uw ISDE-gegevens` and an info button with the API's `isde.uitleg`).
  - Info box (`Melding`, `info`): `In dit overzicht ziet u voor welke verduurzamingsmaatregelen in uw woning in het
verleden de Investeringssubsidie duurzame energie en energiebesparing (ISDE) is verleend.
Het gaat om afgeronde subsidieaanvragen. Deze informatie is alleen bedoeld om u te
informeren. U kunt de gegevens niet aanpassen.`
- **New: Verduurzamen card** between the main card and the contact card. Shown only when the
  API offers the action `bekijk-dakisolatie`:
  - Heading `Uw woning verduurzamen`.
  - Text: `Wij hebben voor uw woning berekend wat betere dakisolatie kost en oplevert. U ziet
ook welke subsidie mogelijk is.`
  - Link `Bekijk advies dakisolatie ›`.
- Contact card (RVO), FAQ card.

`[woning|gebouw]` is the API's `objectAanduiding` (`woning` or `gebouw`); the front-end does
not derive it from the building's use.

### 7. Dakisolatie (Part 3; fixes in Part 4, Task 28)

Replaces the old roof insulation modal. Not in Figma; designed in the patterns above. The order
changes on purpose: the old page calculated only after consent and a contractor choice. Now the
advice comes first, because it is calculated for the citizen from their own data; sharing with a
contractor is the follow-up.

Route `…/energielabel/dakisolatie`, loader `haalDakisolatie`. Title `Dakisolatie`; breadcrumb
`… › [adresKort] › Energielabel › Dakisolatie` (through `kruimelsWoning`, so `overzicht: direct`
leaves Koopwoningen out); back link `Energielabel`.

**Card 1: `[adres]`, section `Uw dak nu`** (`ContentCard` with the address as its title,
`Sectie` level 3)

- `Dit zijn de gegevens over uw dak die wij voor de berekening gebruiken.`
- Data list:
  - `Huidige isolatie`: `[isolatie.soort], [isolatie.dikteMm] mm`, for example `Glaswol, 100 mm`
  - `Huidige R-waarde`: `[rWaarde] m²·K/W` (`2,8 m²·K/W`, `formatRWaarde`, one decimal), with an
    info button: `De R-waarde laat zien hoe goed uw dak warmte vasthoudt. Hoe hoger, hoe beter.`
    **Part 4:** the button sits directly after the value, not at the far end of the row, on
    every width (the WOZ page keeps the Figma placement at the end of the row).
  - `Dakoppervlakte`: `[dakoppervlakteM2] m²` (`vierkanteMeters`)
  - `Daktype`: `[daktype]`
- `Bron: [bronnen, joined with ", "]`, small and subdued, then the link `[klopDitNiet.tekst]`
  (`Klopt dit niet?`, to "Nog niet beschikbaar").

**Card 2: `Ons advies`**

With `advies.status: berekend` and an option with `aanbevolen: true`:

- A `Melding` of type `ok` (LUX's `utrecht-alert--ok` classes, a local check icon) with:
  - Level-3 heading `Wij adviseren isolatie tot R [doelRWaarde].` (`R 8,0`)
  - The option's `toelichting` from the DMN, when present
    (`Dit is de goedkoopste keuze waarmee u subsidie kunt krijgen.`)
  - Data list: `Extra isolatie` (`182 mm`), `Kosten` (`€ 7.207`), `Subsidie` (`€ 1.950`),
    `Kosten na subsidie` (`€ 5.257`), `Besparing per jaar` (`€ 308`), `Terugverdientijd`
    (`17,1 jaar`; `Geen besparing` when the API gives no payback). `Kosten per m²` is not shown
    here.
  - **Part 4:** a space of one line (`--lux-space-md`) between the `toelichting` and the data
    list, and the list's labels in the box's text colour, so they keep their contrast on green.
- Level-3 heading `Alle mogelijkheden`, then the comparison of all options in the API's order:
  - From 768 px a `Tabel` with the caption `Vergelijking van isolatie-opties voor uw dak`. The
    first column is headed `Isoleren tot` and holds a row header `R [doelRWaarde]` per option;
    then `Extra isolatie`, `Kosten`, `Subsidie`, `Kosten na subsidie`, `Besparing per jaar`,
    `Terugverdientijd`. The recommended row says `R 8,0 (aanbevolen)` and is bold; nothing
    depends on colour.
  - **Part 4:** the caption is visually hidden (it stays for a screen reader), because
    `Alle mogelijkheden` already names the table on screen. Column headers do not break inside a
    word group: the amount columns are right-aligned with `white-space: nowrap` on their values,
    and the headers may wrap onto at most two lines (`Kosten na` / `subsidie`); the table may
    scroll sideways inside its card below 960 px rather than squeeze.
  - Below 768 px the same options as a list of small cards (`OptieVergelijking`), one per
    option, with the heading `R [doelRWaarde]`. **Part 4:** each card is a compact data list
    with label and value on one line (label left, value right-aligned), so an option takes six
    short lines instead of twelve. The recommended card has a 2 px border in the brand colour
    and the tag `Aanbevolen` next to its heading (text, so nothing depends on the border).
    The table is hidden with `display: none` there and the list from 768 px, so a screen reader
    meets one of the two.
- Accordion `Hoe hebben we dit berekend?` (closed): `Berekend op [berekendOp]` (long date), a
  data list of `uitgangspunten` as the API sends them (label, already formatted value), and the
  advice's `toelichting` (`Dit is een indicatie. De echte kosten hoort u van een aannemer.`).

With `berekend` but no `aanbevolen` option (no target reaches the ISDE minimum, or a DMN without
the output): no highlighted box; the text `Geen van de mogelijkheden komt in aanmerking voor
subsidie. Hieronder ziet u wat elke keuze kost en oplevert.`, then the comparison and the
accordion as above.

With `advies.status: niet-beschikbaar`: a `Melding` (`error`) with `melding.title` and
`melding.burgerActie` (`Wij kunnen het advies nu niet berekenen. Probeer het later opnieuw.`);
no comparison, no accordion.

**Card 3: `Wat kunt u nu doen?`**

- `Wilt u een offerte? Kies een aannemer. U bepaalt zelf welke gegevens u met de aannemer
deelt.` and the button `Offerte aanvragen bij een aannemer`, only with the action
  `deel-met-aannemer`. The button is `KnopLink`: a router link with LUX's primary button
  classes, because it navigates and submits nothing.
- Without that action (advice unavailable) the card says `U kunt nu geen offerte aanvragen via
deze pagina.` instead of the button.
- The external link `[tekst]` of the action `meer-over-subsidie`
  (`Meer over subsidie voor isolatie (ISDE)`).

Then the contact card (`LVG`) and the FAQ card.

After the citizen refuses on 8b, this page shows `Melding` (`info`) `U heeft geen gegevens
gedeeld.` above card 1. The message travels as router navigation state (`{ geweigerd: true }`),
not in the URL, and disappears on reload.

### 8. Toestemming (Part 3, from the consent wireframes; fixes in Part 4, Task 28)

The wireframes start at the contractor's side (2a). In MijnOverheid the citizen starts, so 2a
is replaced by a contractor choice (8a). Screens 2b and 2c are followed closely, in layout as well
as content; their FR references (FR-05, 07, 08, 10, 11, 14, 36, 38) carry over. 8a and 8b share
the loader `haalAannemers`, 8c uses `haalToestemming`; there is no client-side state between the
steps other than the URL.

Reference designs for the Part 4 changes: `docs/designs/part-4/` (see "Design fixes").

**8a. Kies een aannemer** (`…/dakisolatie/aannemer`)

- Title `Kies een aannemer`; breadcrumb `… › Energielabel › Dakisolatie › Aannemer kiezen`;
  back link `Dakisolatie`.
- Card: `Kies het bedrijf dat u een offerte wilt laten maken. In de volgende stap ziet u welke
gegevens u deelt.`
- `LuxFormFieldRadioGroup` with the legend `Aannemer`: one option per contractor, the name as the
  label and the specialism as the option's description. No ratings and no preselection.
- A `form` with `method="get"` to `…/dakisolatie/toestemming`, so the choice becomes
  `?aannemer=[id]` (an opaque id, no personal data). Buttons: `Volgende` (`LuxButton`,
  primary, submit) and `Annuleren` (`KnopLink`, secondary, back to Dakisolatie).
- Without a choice, submitting is stopped on the page: the field error `Kies een aannemer.`
  (`aria-invalid`), and focus moves to the first radio button.

**8b. Toestemming voor het delen van uw gegevens** (`…/dakisolatie/toestemming?aannemer=[id]`,
wireframe 2b)

The loader finds the contractor in the API's list. An unknown or missing `aannemer` redirects to
8a; the API stays the authority (its 400 on submit).

- Title `Toestemming voor het delen van uw gegevens`; breadcrumb `… › Energielabel ›
Dakisolatie › Toestemming`; back link `Aannemer kiezen` (to 8a).
- One card. At the top a shaded summary (light blue, `--lux-color-...-subtle`) with a data list:
  `Aanvrager`: `[naam] — het bedrijf ontvangt de gegevens`; `Doel`: `[doel]`.
- Three numbered steps. Each heading is an H2 with the number in a filled circle (hidden from
  a screen reader, which hears `1.` instead); the step's content is indented to the heading's
  text on desktop and starts at the card's edge on mobile.
- **Step 1, `Welke gegevens worden gedeeld?`** with the small text `U ziet hier niet de
gegevens zelf, alleen wélke gegevens worden gedeeld. Binnen een set kunt u geen losse
gegevens uitzetten.` Then one bordered block per data set, in the API's order
  (`Gegevenssets`):
  - a heading line with `[naam]` (H3, bold) and `· bron: [bron]` (small, subdued); on the right
    the tag `Verplicht — staat vast` or the checkbox `Delen`;
  - the elements as chips (a list);
  - a required set (`verplicht`) has no control; its id is always sent (a hidden field);
  - an optional set has `LuxCheckbox` `Delen` (its accessible name adds the set's name), checked
    when `standaardAan`; when on, the block is shaded green, when off its text is subdued; below
    the chips `Optioneel — u kiest zelf of u dit deelt.` (italic, small).
  - **Part 4, below 768 px:** the source moves to its own line under the name, without the
    leading `·` (`Bron: [bron]`); the tag or the checkbox moves to a third line, left-aligned; the
    card's side padding drops to `--lux-space-md` and the set blocks' to `--lux-space-sm`, so the
    blocks use the full width.
- **Step 2, `Hoe lang mag het bedrijf de gegevens ophalen?`** **Part 4:** first one line with the
  default: `[dagen] dagen (standaard) · verloopt op [verlooptOp]` and a link-style button
  `Aanpassen` (`aria-expanded`, `aria-controls`). It opens the radio group with one option per
  `termijnen` entry: `[dagen] dagen`, description `verloopt op [verlooptOp]`, the default
  preselected. Once a different duration is chosen, the line shows that one, without
  `(standaard)`. The radio group's legend is the step's heading (`aria-labelledby`), so the
  extra visible legend `Termijn` goes. Without script the group is open; after a 400 it stays
  open with the citizen's choice. The duration is always sent: the radio group stays in the form
  when closed (`hidden`, not removed).
- **Step 3, `In het kort`:** `[toestemmingstekst.kort]`, then the link-style button `Lees de
volledige juridische tekst` (`JuridischeTekst`, `aria-expanded`), which opens the paragraphs of
  `[toestemmingstekst.juridisch]` below it.
- A dashed line, then the checkbox `Ik heb gelezen welke gegevens worden gedeeld, met wie en
waarvoor.`
- Buttons: `Toestemming geven` (primary, submit) and `Weigeren` (secondary). `Toestemming
geven` is disabled until the box is ticked. The hint `Vink eerst aan dat u alles hebt gelezen.`
  (small, italic) is linked with `aria-describedby` and disappears once ticked. Desktop: the
  hint sits beside the buttons, as in the wireframe. **Part 4, below 768 px:** the hint sits
  directly under the checkbox, above the buttons, and both buttons are full width, primary first.
- `Meedoen is vrijwillig. U kunt ook zelf contact opnemen met een aannemer.` (small)
- Submitting posts through a router `action`: `{ aannemerId, gegevenssets: [required ids,
checked optional ids], termijnDagen }` to `POST /woningen/{id}/toestemmingen`. On 201 the
  action redirects to 8c with the `kenmerk`. On 400 the page stays, keeps the citizen's choices,
  and shows a `Melding` (`error`) with the API's `burgerActie` at the top of the form, which
  takes focus. Other errors go to the route's error state.
- `Weigeren` sends nothing to the API and navigates to Dakisolatie with the state
  `{ geweigerd: true }`.

**8c. Toestemming gegeven** (`…/dakisolatie/toestemming/[kenmerk]`, wireframe 2c)

- Title `Toestemming gegeven`; breadcrumb `… › Energielabel › Dakisolatie › Toestemming
gegeven`; back link `Dakisolatie`.
- As built in Part 3: a `Melding` (`ok`) and a data list in a plain card. **Part 4,** after
  wireframe 2c, one card with, centred: a check icon in a green circle (48 px, `aria-hidden`)
  and the sentence `[gedeeldMet] kan uw gegevens nu ophalen om een offerte te maken.` in the
  lead size (`utrecht-paragraph--lead`). The H1 already says `Toestemming gegeven`, so the card
  repeats no heading (the wireframe's heading is the page title here). Then, left-aligned, a shaded summary box
  (light grey, rounded, like 8b's summary) with the data list `Gedeeld met`, `Voor`,
  `Gedeelde gegevens` (the sets as a list without bullets), `Geldig tot` (`[geldigTot]
([termijnDagen] dagen)`), `Kenmerk`. Then the action `terug-naar-woning` as a primary
  `KnopLink` `Terug naar uw woning`, full width on mobile. Below it, small and centred:
  `U kunt deze toestemming altijd intrekken via Beheer gegevens.`, where `Beheer gegevens` is
  the action `beheer-gegevens` (from Part 4 the overview, section 10).
- A `kenmerk` the API does not know (another instance, a restart, someone else's consent) gives
  the 404 page `Deze toestemming is niet gevonden` with `Deze toestemming bestaat niet (meer).`
  and `Naar Dakisolatie ›` (open question 13).

The consent is mocked in the API. Its contract follows the DvTP pattern C described in GBO: the
citizen gives consent, the provider later gets a consent id. No data leaves the mock.

**Contract additions for Part 3 (API 1.5.0)**

- `Aannemer.toestemmingstekst` (required): `{ kort: string, juridisch: string }`, mock copy in
  `api/src/mock/teksten.js`, with the contractor's name filled in by the API:
  - `kort`: `U deelt eenmalig gegevens over uw woning en dak, zodat [naam] een offerte kan maken.
U kunt deze toestemming later intrekken.`
  - `juridisch`: B1 paragraphs separated by a blank line: who receives which data and why, for
    how long, that sharing is voluntary, how to withdraw, and the citizen's AVG rights at the
    contractor, starting with a line that marks it as sample text.
- `Advies.uitgangspunten` lists the new DMN inputs too (ISDE amount and conditions, degree days,
  useful heat per m³, gas price), formatted by the API.
- `Isolatieoptie.terugverdientijdJaar` is nullable.

### Design fixes (Part 4, Task 28)

From the review of the deployed Part 3 pages on 1 December 2026, on desktop and at 375 px,
against the wireframes and this spec. Each fix is described in place (sections 7 and 8); the
reference designs are in `docs/designs/part-4/` (`reference.html`, rendered as PNG per screen).

| Page        | Fix                                                                                                     | Reference                 |
| ----------- | ------------------------------------------------------------------------------------------------------- | ------------------------- |
| Dakisolatie | R-waarde info button directly after the value                                                           | `dakisolatie-desktop.png` |
| Dakisolatie | Space between the advice's text and its data list; labels in the box's text colour                      | `dakisolatie-desktop.png` |
| Dakisolatie | Table caption visually hidden; amounts on one line, headers at most two lines; scroll inside the card   | `dakisolatie-desktop.png` |
| Dakisolatie | Mobile list: label and value on one line; recommended card with a border and the tag `Aanbevolen`       | `dakisolatie-mobiel.png`  |
| 8b          | Duration: the default as one line with `Aanpassen`; no visible legend `Termijn`                         | `toestemming-desktop.png` |
| 8b          | Mobile: less padding, source on its own line, tag or checkbox on a third line                           | `toestemming-mobiel.png`  |
| 8b          | Mobile: the hint under the read checkbox, full-width buttons                                            | `toestemming-mobiel.png`  |
| 8c          | Layout of wireframe 2c: check icon, lead sentence, shaded summary, primary button, Beheer gegevens line | `gegeven-desktop.png`     |

The owner's visual check on the preview decides; where a reference design and this text differ,
the text is leading. As built (runbook, Part 4), three differences are kept and now drawn in the
reference designs too: at 375 px the download button's label wraps to two lines; the heading of
the AVG box stays in the text colour (no LUX dark yellow reaches 4.5:1 on the box); a link on the
grey page background uses LUX's dark blue.

### 9. Shared pages

- `Pagina niet gevonden`: `Deze pagina bestaat niet (meer).` Link `Naar Wonen ›`.
- `Nog niet beschikbaar`: `Deze pagina is nog in ontwikkeling.` Link back.

### 10. Beheer gegevens (Part 4, from the consent wireframes, round 1)

Wireframes 1a (overview), 1b (detail and withdrawing) and 1c (rights after withdrawing), with
their FR references (FR-20 to FR-25, FR-31). One page for all of the citizen's consents, across
properties, under Wonen. The wireframe's left menu and tabs belong to the old "Mijn woning"
site and are not built; the MijnOverheid frame provides the navigation. Reference designs:
`docs/designs/part-4/`.

Every consent has one of four statuses, decided by the API and shown as a tag with its text
(`StatusLabel`); colour only supports the text:

| `status`      | Tag text (`statusTekst`)      | Colour (tag background, text) | Meaning                                         |
| ------------- | ----------------------------- | ----------------------------- | ----------------------------------------------- |
| `actief`      | `Actief · nog niet opgehaald` | light blue, dark blue         | Valid; the company has not fetched anything yet |
| `opgehaald`   | `Opgehaald · nog geldig`      | light green, dark green       | Valid; the company fetched data at least once   |
| `verlopen`    | `Verlopen`                    | light grey, dark grey         | The end date has passed                         |
| `ingetrokken` | `Ingetrokken`                 | light red, dark red           | The citizen withdrew it                         |

Each colour pair meets 4.5:1. The page never derives a status from dates.

**10a. Beheer gegevens** (`/nl/wonen/beheer-gegevens`, wireframe 1a)

- Loader `haalToestemmingen` (`GET /toestemmingen`). Title `Beheer gegevens`; breadcrumb
  `Home › Wonen › Beheer gegevens`; back link `Wonen`.
- Card with the title `Toestemmingen aan bedrijven` and the text `Hier ziet u aan welke
bedrijven u toestemming hebt gegeven om gegevens over uw woning op te halen. De nieuwste staat
bovenaan.`
- A list (`ToestemmingenLijst`), newest first as the API sends it. Each item is one full-width
  link to 10b, like the rows of Koopwoningen, separated by very light lines, with a blue `›`
  at the right:
  - line 1: `[gedeeldMet]` (bold, brand blue);
  - line 2, small and subdued: `[doel] · [woning.adresKort] · [aantalGegevenssets]
gegevenssets` (`1 gegevensset` for one; the API sends the count, the page only chooses the
    word);
  - the status tag; and `[datum.label] [datum.waarde]` (`Geldig tot 15 december 2026`,
    `Verlopen op 21 november 2026`, `Ingetrokken op 11 november 2026`), label from the API.
  - From 768 px the item is a grid: name and line 2 on the left, the tag, the date, the
    chevron; below 768 px they stack, with the tag above the date.
- Below the list, with the action `download-overzicht`: a secondary button `Download overzicht
(CSV)` with a download icon (`DownloadKnop`). It fetches the CSV through `src/api/` and saves
  it as `toestemmingen.csv`. A failure shows a `Melding` (`error`) with the `burgerActie` under
  the button, which takes focus.
- Without consents: `U heeft nog geen toestemming gegeven aan een bedrijf.` and no download
  button (the API leaves the action out).
- No FAQ card and no contact card in this iteration.
- Print: the frame and the download button are hidden (`@media print`), so the browser's print
  to PDF gives a clean overview.

**10b. Toestemming voor [gedeeldMet]** (`/nl/wonen/beheer-gegevens/[kenmerk]`, wireframe 1b)

- Loader `haalToestemming`. Title `[gedeeldMet]`; breadcrumb `Home › Wonen › Beheer gegevens ›
[gedeeldMet]`; back link `Beheer gegevens`.
- Card 1, title `Over deze toestemming` with the status tag on its right (below the title on
  mobile), then a data list: `Woning`
  (`[woning.adres]`), `Doel` (`[doel]`), `Gegeven op` (`[gegevenOp]`, date and time),
  `[datum.label]` (`[datum.waarde]`), `Kenmerk` (`[kenmerk]`).
- Section `Gedeelde gegevens` (H3): the sets as chips, as on 8b, with the small text `U ziet
hier niet de gegevens zelf.`
- Section `Logboek` (H3): `Wat er met deze toestemming is gebeurd, de nieuwste bovenaan.` and an
  ordered list of `logboek`, each `[moment]` (date and time, bold) and `[tekst]`, with a thin
  line on the left as in the wireframe. The log is the API's (FR-31).
- Card 2, only with the action `trek-in`, title `Toestemming intrekken`: `Trekt u deze
toestemming in? Dan kan [gedeeldMet] geen nieuwe gegevens meer ophalen. Gegevens die het
bedrijf al heeft, blijven bij het bedrijf.` and a secondary `KnopLink` `Trek toestemming in`
  to 10c. The wireframe's red block is not used: the action is reversible by giving consent
  again, and the confirmation page carries the weight.
- Without `trek-in` (expired or withdrawn): no card 2. A withdrawn consent with
  `opgehaaldeGegevens` shows the box of 10d (`Al opgehaalde gegevens verwijderen?`) instead.
- Then `Naar Beheer gegevens ›`.
- An unknown `kenmerk`: the 404 page `Deze toestemming is niet gevonden`, `Deze toestemming
bestaat niet (meer).`, `Naar Beheer gegevens ›` (the `toestemming` variant, now with a link
  per route: under Dakisolatie to Dakisolatie, under Beheer gegevens to the overview).

**10c. Toestemming intrekken** (`/nl/wonen/beheer-gegevens/[kenmerk]/intrekken`)

- Loader `haalToestemming`; without the action `trek-in` it redirects to 10b (the API decides
  whether withdrawing is possible). Title `Toestemming intrekken`; breadcrumb `… › Beheer
gegevens › [gedeeldMet] › Intrekken`; back link `[gedeeldMet]`.
- Card: `Weet u zeker dat u uw toestemming voor [gedeeldMet] wilt intrekken?` (lead), a data
  list `Bedrijf`, `Doel`, `Woning`, then the H2 `Wat gebeurt er dan?` with a list:
  - `[gedeeldMet] kan vanaf nu geen gegevens meer ophalen.`
  - `Gegevens die het bedrijf al heeft, blijven bij het bedrijf. U kunt het bedrijf vragen ze
te verwijderen.`
  - `U kunt de toestemming niet terugzetten. Wilt u later toch gegevens delen? Dan geeft u
opnieuw toestemming.`
- A router `Form` with `method="post"`: `Ja, trek mijn toestemming in` (`LuxButton`, primary,
  submit) and `Annuleren` (`KnopLink`, secondary, to 10b). Mobile: full width, primary first.
- The action posts to `POST /toestemmingen/{kenmerk}/intrekking`. On 201 it redirects to 10d.
  On 409 (already withdrawn or expired) the page shows a `Melding` (`error`) with the
  `burgerActie`, which takes focus, and the submit button goes (the `Annuleren` link stays,
  now `Terug`). A 404 goes to the not-found page.

**10d. Toestemming ingetrokken** (`/nl/wonen/beheer-gegevens/[kenmerk]/ingetrokken`,
wireframe 1c)

- Loader `haalToestemming`; with a `status` other than `ingetrokken` it redirects to 10b.
  Title `Toestemming ingetrokken`; breadcrumb `… › Beheer gegevens › [gedeeldMet] ›
Ingetrokken`; back link `Beheer gegevens`.
- A `Melding` (`ok`): `[gedeeldMet] kan geen nieuwe gegevens meer ophalen. Probeert het bedrijf
het toch, dan wordt dat geweigerd.`
- Data list: `Ingetrokken op` (`[ingetrokkenOp]`, date and time), `Kenmerk`.
- With `opgehaaldeGegevens` (the company fetched data before the withdrawal), a section in a
  light yellow box (`Melding`-like, local `AvgKader`, no warning icon: it is information) with
  the H2 `Al opgehaalde gegevens verwijderen?`, the API's `opgehaaldeGegevens.uitleg` (B1, from
  `teksten.js`, for example `Op 26 november 2026 heeft IsolatieGroep Rotterdam al gegevens
opgehaald. Die gegevens staan nu bij het bedrijf. Wilt u dat het bedrijf ze verwijdert? Dat
vraagt u zelf aan het bedrijf. Dat is uw recht volgens de privacywet (AVG).`), and a data
  list `Contact`: `[contact.naam]` (`Privacyfunctionaris`), `E-mail` as a `mailto:` link
  (`[contact.email]`). FR-24 and FR-25.
- `Naar Beheer gegevens ›`.

**Entrances**

- Wonen (section 1): a fourth card, see there.
- Woning (section 3): below the main card, the action `beheer-gegevens` as `Beheer gegevens ›`
  (`MeerLink`) with the text `Bekijk aan welke bedrijven u gegevens over uw woningen hebt
gegeven.`
- 8c: the line `U kunt deze toestemming altijd intrekken via Beheer gegevens.`

**Sandbox note** in the stand-in frame's band, on every page (the frame does not know the
route): `Nagebootst MijnOverheid-kader. Geen onderdeel van de oplevering. Toestemmingen die u
hier geeft of intrekt, worden niet bewaard.`

## Stand-in frame and scenario switch

The stand-in frame reproduces the frame visible in the designs, only far enough to read the
content in context: a header with the hanging Rijksoverheid logo, `MijnOverheid`, the citizen's
name `R. Janssen` with a person icon and a blue `Uitloggen` (inactive); the side menu (Home, Berichtenbox with a badge,
Lopende zaken, Identiteit, Financiën, Werk, Gezondheid, Wonen (active), Vervoer, Onderwijs,
Instellingen; all except Wonen inactive); and the dark footer with its four columns.

- A band above the header says: `Nagebootst MijnOverheid-kader. Geen onderdeel van de
oplevering.` From Part 4 it adds: `Toestemmingen die u hier geeft of intrekt, worden niet
bewaard.` (open question 13). In print the frame is hidden.
- The frame lives in `src/frame/`. Content pages do not import from it. It is switched off
  with `VITE_FRAME=off` at build time or `?kader=uit` at run time; the content then renders
  in a plain page with the same width as the MijnOverheid content column.
- The **scenario switch** sits in the band: a select with `Geen woning`, `Eén woning` and
  `Drie woningen`. Changed with the owner on 19 November 2026 (plan Task 21): the default is
  `Eén woning`, in the API and the front-end. The switch was hidden while the first pages
  were built on that one path, and is shown again since 20 November 2026
  (`TOON_SCENARIO_KEUZE` in `src/frame/StandInFrame.tsx`). The frame follows the delivered
  design (`koopwoningen - desktop.pdf`): hanging logo, icons in the side menu, the design's
  footer columns and citizen name (`R. Janssen`). The design's `English` at the top right of
  the header is left out: the owner calls it an error in the design. A scenario change goes to
  Koopwoningen, where the scenarios differ. The choice goes to the API as the header
  `X-LVG-Scenario` and is
  kept in `sessionStorage` (no personal data; only the scenario name), read in the API client
  and the switch's event handler, never while rendering. The API ignores the
  header unless `LVG_SCENARIOS=on` is set, which it is on `acc`, the stable release (owner,
  20 November 2026), previews and locally, and not in any future production setup.
- Each browser tab is its own sandbox (owner, 1 December 2026, Task 30a). The API client
  creates a random id (a UUID: no personal data) on its first request, keeps it in
  `sessionStorage` under `lvg-sessie`, and sends it as the header `X-LVG-Sessie`. The API keeps
  the consents given and withdrawn in this sandbox per session and scenario, so one visitor
  never sees another's changes. Next to the scenario switch the band has a button
  `Opnieuw beginnen`: it starts a new session (a new id: the history is back as delivered and
  the session's own consents are gone) and goes to Wonen. The old session's entries go with the
  API's daily clean-up. A new tab starts its own session.
- The build line (`lvg.open-regels.nl · build c80d7d7 · #17`) moves from the page footer into
  the band.
- On `acc` only, the band has a button `Feedback` after `Opnieuw beginnen`. It opens a form whose
  message and screenshots become an issue in GitLab (`showcases/lvg`). The stable release has
  neither the button nor its code. Designed separately: `2026-12-05-feedback-design.md`.

## Front-end architecture

### Stack

| Part       | Choice                                                                                                                                                                                 |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework  | React 18 (unchanged). React 19 and Next.js follow with the port (#37)                                                                                                                  |
| Language   | TypeScript with `strict: true` for everything in `src/`; `tsc --noEmit` in the checks                                                                                                  |
| Routing    | React Router 7 in data mode (`createBrowserRouter` with loaders and actions), basename configurable                                                                                    |
| Components | `@lux-design-system/components-react` and `@lux-design-system/design-tokens` (the light MijnOverheid set). `@lux-design-system/font` ships no font files, so no font is imported (#43) |
| Styling    | SCSS modules (`Component.module.scss`) on LUX tokens (`--lux-*`). Tailwind and the PostCSS config are removed; `lucide-react` went with the old page (Task 26)                         |
| Validation | zod schemas in `src/api/schemas.ts`, one per API response, mirroring `api/openapi.yaml`                                                                                                |
| Icons      | Local SVG components in `src/components/icons/`, `aria-hidden`                                                                                                                         |
| Tests      | Vitest with Testing Library, jsdom and axe for components and pages; Playwright with `@axe-core/playwright` for walkthroughs                                                           |

Versions come from npm under the 14-day cooldown in `.npmrc`; none are pinned in this spec,
except `typescript ~6.0.3`, which `typescript-eslint` requires (plan Task 15).
MijnOverheid wraps the LUX tokens as `--moh-*`, which are not public; the port maps `--lux-*`
to them.

### Structure

The folders follow the layers of the code conditions (6.4), so the port can move them into an
extension library largely as they are.

```text
src/
  main.tsx                 router and root; the one global stylesheet import; the frame unless VITE_FRAME=off
  styles/global.scss       imports the LUX tokens; nothing else
  styles/_mixins.scss      shared SCSS (breakpoints, the label column)
  routes.tsx               the route table above, with loaders and actions
  api/                     the only module that fetches ("services" in the code conditions)
    client.ts              fetch wrapper: Accept-Language, scenario header, 15 s timeout,
                           problem+json to ApiError (title, detail, burgerActie)
    schemas.ts             zod schemas for every response
    wonen.ts               one function per API operation, returning validated data
    acties.ts              action types to routes, and API links to targets (presentation only)
  pages/                   one component per route ("page" layer), plus RouteFout (errorElement),
                           Hoofdinhoud (the content column), paginaKader (breadcrumbs, paths)
                           and paginaOnderdelen (shared page parts: MeerLink, ApiLink, cards)
  features/                page sections that take data and copy as props ("feature" layer):
                           wonen/WonenKaarten, koopwoningen/WoningLijst, woning/Sectie,
                           dakisolatie/ (HuidigDak, Advies, OptieVergelijking, VolgendeStap),
                           toestemming/ (Gegevenssets, Termijnen, JuridischeTekst; Part 4:
                           TermijnKeuze), beheer/ (Part 4: ToestemmingenLijst, Logboek,
                           DownloadKnop, AvgKader)
  components/              UI components ("UI component" layer): ContentCard, DataList,
                           Breadcrumb, PageTitle, InfoToggle, EnergielabelSchaal, LabelTegel,
                           ContactCard, FaqCard, Tabel, Melding, Koppeling, LinkNaar, KnopLink,
                           LoadState, ErrorState, icons/; Part 4: StatusLabel, GegevensChips
  frame/                   StandInFrame, ScenarioSwitch, BuildLine, kaderRoute, kaderIconen
  lib/                     buildInfo.ts, siteInfo.ts (titles, site URL), format.ts (Intl only)
  test/                    axe, render helpers, contract examples, setup
vite/                      luxCssPlugin (build), socialMetaPlugin (build), swaHeadersPlugin
                           (preview), lvgApiPlugin (dev and preview)
e2e/                       Playwright walkthroughs, with their own tsconfig
```

Removed in Part 3 (Task 26): `App.jsx`, `PageHeader`, `PublicInfoSection`,
`PersonalInfoSection`, `LoginPrompt`, `RoofInsulationModal`, `DataStatus`, `useAuth`,
`useProperty`, `useInsulationCalculation`, `authService`, `propertyService`,
`mockPropertyData`, `operatonService`, `insulationParams`, and their tests. Their logic moved
to `api/` in Part 1.

### Rules for the front-end

- Data comes only from route loaders and actions through `src/api/`. Pages pass data down;
  features and UI components never fetch, and UI components take their text as props.
- Every response is parsed with its zod schema. A response that does not match is treated as
  an error (`ErrorState` with a generic `burgerActie`), never rendered half.
- Requests time out after 15 seconds and then show the error state with `Probeer het later
opnieuw.`; the page offers `Probeer opnieuw`.
- `format.ts` may format numbers, amounts and dates with `Intl` in `nl-NL`. It may not round
  to a different precision, add, compare or convert.
- Which links and buttons appear follows `acties`, `status` and `weergave` in the response. A
  page never shows an action the API did not offer.
- Client-side checks in forms only give direct feedback; the API's 400 is the real check, and
  its `burgerActie` is shown at the field or form.
- Browser storage is never read while rendering, and never holds personal data.
- No inline scripts or `style` attributes in markup, so the strict CSP holds.
- Every page sets `document.title` to `[Paginatitel] - MijnOverheid` and moves focus to the
  H1 after navigation. On acceptance and in local builds the title keeps the environment
  marker in front (`ACC · `, `LOCAL · `), as the tab title in `index.html` has it (owner,
  20 November 2026).

## LVG API

### Principles

- Design first: `api/openapi.yaml` (OAS 3.0) is written and linted before the handlers. It is
  the source for the later API section of the functional design.
- The API is the only place for business rules and source integration: mock registers now,
  real sources later, and Operaton for the decision.
- Each resource returns what one page needs, already decided: statuses, outcomes, allowed
  actions and texts the citizen must see.

### Endpoints

| Method and path                                   | Returns                                                                                                                       |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/v1/openapi.json`                        | The contract (ADR requirement)                                                                                                |
| `GET /api/v1/wonen`                               | Landing cards with their texts and links (`acties`)                                                                           |
| `GET /api/v1/woningen`                            | `weergave` (`lijst`, `direct` or `leeg`), the properties (id, short address, address with town, kind, year, label class), FAQ |
| `GET /api/v1/woningen/{id}`                       | The four summary sections, each with `status` (`beschikbaar`, `niet-beschikbaar`) and its fields, FAQ                         |
| `GET /api/v1/woningen/{id}/kadaster`              | Parcel data, map and photo links, product links, owner information link, contact                                              |
| `GET /api/v1/woningen/{id}/woz`                   | WOZ fields with their explanation texts, report link, contact                                                                 |
| `GET /api/v1/woningen/{id}/energielabel`          | Label class, `objectAanduiding`, dates, `geldigheid` status, ISDE link, contact, `acties`                                     |
| `GET /api/v1/woningen/{id}/dakisolatie`           | Current roof, options with final amounts, `aanbevolen` option, assumptions, sources, `acties`                                 |
| `GET /api/v1/woningen/{id}/aannemers`             | Contractors that may be offered, the consent sets and durations for each, and (from 1.5.0) the consent texts                  |
| `POST /api/v1/woningen/{id}/toestemmingen`        | Creates a mock consent: body has contractor, sets and duration. Returns 201 with kenmerk and validity                         |
| `GET /api/v1/toestemmingen/{kenmerk}`             | One consent, as shown on 8c and (from 1.6.0) on 10b to 10d: status, log, fetched data, `acties`                               |
| `GET /api/v1/toestemmingen`                       | From 1.6.0: the citizen's consents, newest first, and `acties`; as CSV with `Accept: text/csv`                                |
| `POST /api/v1/toestemmingen/{kenmerk}/intrekking` | From 1.6.0: withdraws a consent; 201 with the updated consent, 409 when it is expired or already withdrawn                    |

The contract is at version 1.7.0 on `acc` and 1.4.0 on `main` (`api/CHANGELOG.md`): 1.5.0 came
with Part 3, 1.6.0 with Part 4 (see "Contract additions for Part 4" below), 1.7.0 with the
sandbox per browser tab (Task 30a), and the acc-only `POST /feedback` has its own spec. Every `woning`
reference carries `overzicht` (`lijst` or `direct`). Every response carries `Content-Language: nl` and `API-Version`. Errors are
`application/problem+json` with `type`, `title`, `status`, `detail` and `burgerActie`.

Example: `GET /api/v1/woningen/{id}/dakisolatie` for the demo property after Part 3 (DMN version
23, the parameters under "DMN"), abridged to the recommended option:

```json
{
  "woning": {
    "id": "w-7f3a",
    "adresKort": "Voorbeeldlaan 73 B",
    "adres": "Voorbeeldlaan 73 B, 3000 SS Rotterdam",
    "overzicht": "lijst"
  },
  "huidigDak": {
    "isolatie": { "soort": "Glaswol", "dikteMm": 100, "rWaarde": 2.8 },
    "dakoppervlakteM2": 120,
    "daktype": "Zadeldak",
    "bronnen": ["Kadaster", "BAG", "LVG"]
  },
  "advies": {
    "status": "berekend",
    "berekendOp": "2026-12-01",
    "opties": [
      {
        "doelRWaarde": 8,
        "aanbevolen": true,
        "extraDikteMm": 182,
        "kostenEur": 7207,
        "kostenPerM2Eur": 60,
        "subsidieEur": 1950,
        "nettoKostenEur": 5257,
        "besparingPerJaarEur": 308,
        "terugverdientijdJaar": 17.1,
        "toelichting": "Dit is de goedkoopste keuze waarmee u subsidie kunt krijgen."
      }
    ],
    "uitgangspunten": [{ "label": "Warmtegeleiding isolatiemateriaal", "waarde": "0,035 W/m·K" }],
    "toelichting": "Dit is een indicatie. De echte kosten hoort u van een aannemer."
  },
  "acties": [
    { "type": "deel-met-aannemer", "href": "/api/v1/woningen/w-7f3a/aannemers" },
    {
      "type": "meer-over-subsidie",
      "href": "https://www.rvo.nl/subsidies-financiering/isde",
      "tekst": "Meer over subsidie voor isolatie (ISDE)"
    }
  ]
}
```

The other three options for this roof (R 2,8 now, 120 m²), as the DMN computes them:

| Target | Extra  | Cost    | ISDE    | After subsidy | Saving per year | Payback   | Recommended |
| ------ | ------ | ------- | ------- | ------------- | --------------- | --------- | ----------- |
| R 3,0  | 7 mm   | € 277   | € 0     | € 277         | € 32            | 8,7 jaar  | no          |
| R 4,0  | 42 mm  | € 1.663 | € 0     | € 1.663       | € 142           | 11,7 jaar | no          |
| R 6,0  | 112 mm | € 4.435 | € 0     | € 4.435       | € 253           | 17,5 jaar | no          |
| R 8,0  | 182 mm | € 7.207 | € 1.950 | € 5.257       | € 308           | 17,1 jaar | yes         |

R 6,0 adds Rd 3,2, below ISDE's 3,5, so it gets no subsidy; R 8,0 adds 5,2 and is the cheapest
option that does. The payback is the cost after subsidy divided by the saving as shown, in
whole euros, so a citizen who checks the sum gets the same answer (owner, 1 December 2026).
The build checks these values against local Operaton (plan Tasks 23b and 23c).

When Operaton is unavailable, `advies` is `{ "status": "niet-beschikbaar", "melding": { … } }`
with a `Probleem` holding the `burgerActie`, still with HTTP 200, and `acties` lacks
`deel-met-aannemer`. From Part 1b the contract ties these fields to the status with `oneOf`.

**Contract additions for Part 4 (API 1.6.0)**

All additions are backwards compatible (a minor version, `api/README.md`).

- `GET /toestemmingen`: `ToestemmingenOverzicht` `{ toestemmingen: ToestemmingInLijst[], acties }`,
  newest first by `gegevenOp`, for the scenario's citizen: the mock history plus the consents
  given in this API instance's memory. `acties` holds `download-overzicht` (`href:
/api/v1/toestemmingen`, `tekst: Download overzicht (CSV)`) when the list is not empty.
- The same path with `Accept: text/csv` returns the overview as CSV: UTF-8 with a byte order
  mark, `;` as separator (Dutch spreadsheet default), a header row `Kenmerk;Bedrijf;Doel;Woning;
Status;Gegeven op;Geldig tot;Ingetrokken op`, dates as `jjjj-mm-dd`, the status as its tag text,
  and `Content-Disposition: attachment; filename="toestemmingen.csv"`. Any other `Accept` that
  allows neither JSON nor CSV gives 406.
- `ToestemmingInLijst`: `kenmerk`, `woning` (`WoningVerwijzing`), `gedeeldMet`, `doel`,
  `aantalGegevenssets`, `status` (`actief`, `opgehaald`, `verlopen`, `ingetrokken`),
  `statusTekst`, `datum` `{ label, waarde }` (`Geldig tot`, `Verlopen op` or `Ingetrokken op`
  with a date).
- `Toestemming` (also `GET /toestemmingen/{kenmerk}` and the 201 of `POST
/woningen/{id}/toestemmingen`) gains: `status`, `statusTekst`, `datum`, `gegevenOp`
  (date-time), `ingetrokkenOp` (date-time, only when withdrawn), `logboek` (`[{ moment, tekst
}]`, newest first), and `opgehaaldeGegevens` (only when the company fetched data:
  `{ opgehaaldOp, uitleg, contact: { naam, email } }`). Its `acties` add `trek-in` (`href:
/api/v1/toestemmingen/{kenmerk}/intrekking`, `tekst: Trek toestemming in`) for `actief` and
  `opgehaald`; `beheer-gegevens` now has `href: /api/v1/toestemmingen`.
- `POST /toestemmingen/{kenmerk}/intrekking`, no body: withdraws the consent and returns 201
  with the updated `Toestemming` and `Location: /api/v1/toestemmingen/{kenmerk}`. 404 for an
  unknown `kenmerk` (or another scenario's), 409 (`Conflict`, a new shared response) when the
  status is `verlopen` or `ingetrokken`, with `burgerActie` `Deze toestemming is al
ingetrokken of verlopen. Bekijk het overzicht.`
- `GET /wonen` adds the card `toestemmingen`; `GET /woningen/{id}` adds `acties` with
  `beheer-gegevens`.
- Log texts (`teksten.js`): `Toestemming gegeven`, `Gegevens opgehaald door [naam]`,
  `Toestemming verlopen`, `Toestemming ingetrokken`. Each contractor gets a mock privacy
  contact `{ naam: 'Privacyfunctionaris', email: 'privacy@[slug].example' }` (the reserved
  `.example` domain, so no real address is shown).

The API derives the status in this order: `ingetrokken` when withdrawn; `verlopen` when
`geldigTot` is before today; `opgehaald` when the log has a fetch; otherwise `actief`. Dates use
the API's clock (`vandaag()`), so the mock history stays consistent on any day.

### Version policy

Recorded in the contract's `info.description` and in `api/README.md` (plan Part 1b):

- The major version is in the path (`/api/v1`). `info.version` and the `API-Version` header
  carry the full semantic version.
- Additions that existing clients can ignore (new fields, new operations, new action types)
  raise the minor version. Fixes raise the patch version.
- A breaking change is only made in a new major version (`/api/v2`). The previous major
  version is served alongside for at least six months. Its responses then carry the
  `Deprecation` and `Sunset` headers, and the change is announced in `api/CHANGELOG.md` and to
  MijnOverheid before release.
- Every response in the contract has an example, which the API tests validate against its
  schema. They double as the example requests and responses Logius asks for.

### Citizen identity

The API identifies the citizen only through the development header `X-LVG-Scenario`. In
MijnOverheid the backend holds the DigiD session and calls sources server-to-server. How it
tells LVG who the citizen is (BSN or a pseudonym), and how it authenticates to LVG (for example
Digikoppeling with mTLS, or OAuth client credentials), is decided at the Logius intake (open
question 8). Until then the contract declares no security scheme.

The header `X-LVG-Sessie` identifies no one: it only separates sandboxes, so visitors of the
same instance do not see each other's consents (Task 30a). The API honours it in every
environment. Without a valid id (a UUID) a request falls back to one shared sandbox, as
contract tests and tools such as `curl` do.

### Operaton

- `api/src/operaton/` holds the call to `bereken_isolatie_opties`, moved from
  `src/services/operatonService.js`. The cost parameters and target R-values move from
  `insulationParams.js` and `fetchAllCalculations` into `api/src/operaton/parameters.js`.
- The base URL is the app setting `OPERATON_BASE_URL`: `https://operaton.open-regels.nl/engine-rest`
  on Azure, `http://localhost:8081/engine-rest` locally with `OPERATON_USER` /
  `OPERATON_PASSWORD`. Credentials never leave the server side.
- The API rounds and maps the DMN outputs into the response. `kostenPerM2Eur` is computed in
  the API, not in the browser.
- The API takes `aanbevolen` from the DMN, not from its own rules (see below). If the deployed
  DMN lacks that output, no option is marked and the page shows the table without a
  highlighted advice. The API does not fall back to a rule of its own.
- Roof area comes from a roof field in the source data (`dak.oppervlakte_m2` in the mock), no
  longer from floor area.

### DMN `bereken_isolatie_opties`

A COLLECT decision table with four rules, one per target R-value (3.0, 4.0, 6.0, 8.0). Its
source is `dmn/bereken_isolatie_opties.dmn` (see `dmn/README.md`). Version 22 (iteration 1) added
the boolean output `aanbevolen`, fixed `true` for 6.0.

Version 23 (Part 3) makes the amounts follow the roof and the rules, keeping the key, the
existing inputs and every output name:

| Output                                                                      | Version 23                                                                                                                                                                                                                                              |
| --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `extra_dikte_mm`, `materiaal_kosten`, `installatie_kosten`, `totale_kosten` | Unchanged formulas                                                                                                                                                                                                                                      |
| `besparing_jaar`                                                            | `dak_oppervlakte_m2 × (1 / huidige_r_waarde − 1 / doel_r_waarde) × graaddagen × 24 / 1000 / kwh_per_m3_gas × gasprijs_per_m3`, in whole euros                                                                                                           |
| `subsidie`                                                                  | When the added insulation (`doel_r_waarde − huidige_r_waarde`) is at least `subsidie_min_rd` and the roof at least `subsidie_min_m2`: `min(dak_oppervlakte_m2, subsidie_max_m2) × subsidie_per_m2`, never more than `totale_kosten`; otherwise 0        |
| `netto_kosten`                                                              | `totale_kosten − subsidie`                                                                                                                                                                                                                              |
| `terugverdientijd`                                                          | `netto_kosten / besparing_jaar` (the saving in whole euros, as shown), one decimal; null when there is no saving                                                                                                                                        |
| `aanbevolen`                                                                | True for the lowest target whose added insulation reaches `subsidie_min_rd` (on a roof of at least `subsidie_min_m2`): per rule, this target qualifies and the previous target does not. False otherwise; when no target qualifies, none is recommended |
| `aanbeveling`                                                               | `Dit is de goedkoopste keuze waarmee u subsidie kunt krijgen.` when `aanbevolen`, else empty                                                                                                                                                            |

New inputs, sent by the API from `api/src/operaton/parameters.js`, and listed on the page under
"Hoe hebben we dit berekend?":

| Input             | Value | Meaning                                                  | Source                                        |
| ----------------- | ----- | -------------------------------------------------------- | --------------------------------------------- |
| `subsidie_per_m2` | 16.25 | ISDE subsidy for roof insulation, one measure, € per m²  | RVO, ISDE 2026                                |
| `subsidie_min_rd` | 3.5   | Minimum Rd of the added insulation, m²·K/W               | RVO, ISDE 2026                                |
| `subsidie_min_m2` | 20    | Minimum roof area, m²                                    | ISDE 2026                                     |
| `subsidie_max_m2` | 200   | Maximum roof area with subsidy, m²                       | ISDE 2026                                     |
| `graaddagen`      | 2900  | Heating degree days per year                             | Assumption for this sandbox (open question 7) |
| `kwh_per_m3_gas`  | 8.8   | Useful heat per m³ of gas (about 90 % boiler efficiency) | Assumption for this sandbox                   |
| `gasprijs_per_m3` | 1.40  | Gas price, € per m³                                      | Assumption for this sandbox                   |

Every rule computes its own values from these inputs; no amount is fixed per rule any more.
The decision still judges one option at a time, which is why the recommendation is a condition
on that option alone.

### Mock data and scenarios

- `api/src/mock/` holds the three scenarios. `drie-woningen` has the fictional Voorbeeldlaan
  73 B (`w-7f3a`) plus the two other addresses
  from the design, Straatnaam 23 (`w-2c91`, label A) and Regenboogweg 9 (`w-b04e`, label C).
  `een-woning`, the default, has only Voorbeeldlaan 73 B. `geen-woning` is empty. Mock ids are
  opaque. Six contractors, without ratings.
- **Every property has building data (Task 30b),** so each Energielabel page offers the roof
  insulation advice, and every consent in the history belongs to a property where it can be
  given. A property without building data is covered by the API and page tests only. Every
  roof's R-value stays below the lowest target (3.0); above it, the decision gives a negative
  thickness and negative costs.

  | Property           | Roof now                                | Recommended (version 23)                 |
  | ------------------ | --------------------------------------- | ---------------------------------------- |
  | Voorbeeldlaan 73 B | Zadeldak, 120 m², glaswol 100 mm, R 2,8 | R 8,0: € 5.257 after subsidy, 17,1 years |
  | Straatnaam 23      | Zadeldak, 64 m², glaswol 95 mm, R 2,6   | R 8,0: € 2.952 after subsidy, 16 years   |
  | Regenboogweg 9     | Plat dak, 68 m², steenwol 40 mm, R 1,1  | R 6,0: € 2.743 after subsidy, 4,9 years  |

- **Consent history (Part 4),** in `api/src/mock/toestemmingen.js`, dated from the API's
  clock (D is today), so the four statuses hold on any day. `een-woning` has four consents on
  Voorbeeldlaan 73 B; `drie-woningen` has the same four, with WarmteWerken on Straatnaam 23 and
  DakTotaal on Regenboogweg 9; `geen-woning` has none. Kenmerken use the numbers 9001 to 9004,
  so they never collide with the day counter of new consents.

  | Kenmerk (date part from `gegevenOp`) | Company                 | Given       | Days | Sets | Log                               | Status        |
  | ------------------------------------ | ----------------------- | ----------- | ---- | ---- | --------------------------------- | ------------- |
  | `TS-…-9004`                          | EcoTherm Isolatie       | D−2, 09:12  | 14   | 2    | given                             | `actief`      |
  | `TS-…-9003`                          | IsolatieGroep Rotterdam | D−5, 10:12  | 14   | 3    | given; fetched D−5, 10:14         | `opgehaald`   |
  | `TS-…-9002`                          | WarmteWerken            | D−40, 15:30 | 30   | 3    | given; fetched D−39; expired D−10 | `verlopen`    |
  | `TS-…-9001`                          | DakTotaal B.V.          | D−25, 11:05 | 30   | 2    | given; withdrawn D−20, 08:40      | `ingetrokken` |

  A withdrawal of a history consent is kept in memory per session and scenario, like new
  consents (Task 30a).

- The design's second list entry is a "Huurwoning" with label G. Rental properties are out of
  scope, so it is not in the mock.
- Mock data is imported only by the API's source layer, so a real source replaces one module.

### Hosting and local development

- `api/` is a Node.js Azure Functions app (programming model v4) deployed as SWA managed
  functions, with `platform.apiRuntime: "node:22"` in `staticwebapp.config.json`. Managed
  functions do not run Node 24, so the API's code and tests must also pass on Node 22.
- The handlers are plain functions (`request → { status, headers, body }`) in `api/src/core/`.
  Thin adapters in `api/src/functions/` register them with Azure Functions. Tests call the
  core directly.
- Locally, a small Vite plugin mounts the same core handlers on `/api` in the dev server, so
  `npm run dev` runs front-end and API together without Azure Functions Core Tools. The SWA
  CLI is documented in the runbook as an optional check of the real runtime.
- The workflows build the API from its own lockfile (`npm ci` in `api/`), run its tests, and
  deploy it with `api_location: 'api'` and `skip_api_build: true`, so the lockfile decides
  what ships, as it already does for the front-end.
- The existing dev proxy to `localhost:8081` in `vite.config.js` is removed: the API calls
  Operaton directly.
- In CI the API is installed, contract-checked and tested on Node 22.23.4 after the front-end
  build, then pruned and deployed. Its own `.npmrc` applies the 14-day cooldown.
- From Part 2, `vite preview` also serves the API and the CSP headers from
  `staticwebapp.config.json`, so the Playwright walkthroughs run against the built site with
  the real policy, locally and in CI, before deployment.

## Accessibility and language

- WCAG 2.2 AA. Checked with axe in the component and page tests, with `@axe-core/playwright`
  in every walkthrough, and by hand with keyboard and a screen reader as the runbook
  describes. An accessibility failure blocks the merge, as it would at Logius.
- B1 Dutch for all copy written in this spec. Copy taken over from the designs is kept as is
  and marked for review by G&B.
- One H1 per page; card headings are H2, subsections H3.
- Tables have captions; data lists use description-list semantics; the energy label scale has
  a text equivalent (`Energielabel C`) and does not rely on colour.
- Visible focus, targets of at least 24 by 24 px, no information only in colour.

## Privacy and security

- No personal data in URLs, logs, `localStorage` or `sessionStorage`. Woning ids are opaque.
- The scenario header is ignored unless `LVG_SCENARIOS=on`.
- `dist/` contains no `localhost:8081`, `demo:demo` or Operaton URL (`npm run check-bundle`,
  complete since Task 19).
- Both Static Web Apps send this policy in `globalHeaders`:
  `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`.
  No `unsafe-inline` and no `unsafe-eval`. React's `style` prop sets styles through the DOM,
  which this policy allows; markup carries no `style` attributes or inline scripts.
- `@lux-design-system/components-react` injects its CSS at run time as `<style>` elements, which
  `style-src 'self'` blocks, and LUX publishes no separate CSS package. Decided with the owner
  on 19 November 2026 (plan Task 17): `vite/luxCssPlugin.js` moves that CSS into an ordinary
  stylesheet during the build and removes the injection, so the policy stays as written. The
  dev server keeps the injection and sends no CSP; the build, `vite preview` and the deployed
  sites use the extracted stylesheet. The port (#37) meets the same question with
  `@mijnoverheid/ui`.
- `LuxAlert`'s icon (`LuxIcon`) renders a `<style>` element (`svg { fill: currentColor }`),
  which the same policy blocks; extracting it would fill every SVG on the page. The info box and
  the error state therefore use a local `Melding` with LUX's alert classes and a local icon
  (plan Task 22). Every component and page test now fails on a `<style>` element.
- The mock consent stores nothing outside the API's memory, in a capped store (Part 1b). From
  Part 4 the overview adds a fixed mock history; withdrawals live in the same memory. Neither
  is persistent; a persistent store is issue #56 (open question 13). From Task 30a both are
  kept per session and scenario, and the store holds at most 1,000 given consents and 1,000
  withdrawals per instance; beyond that the oldest entry goes.
- The CSV export is fetched by `src/api/` and saved from memory (a `blob:` URL that is revoked
  right after); it carries addresses and company names, never a BSN, and its URL carries none.
- The API logs no request data and no source error messages, only error names (Part 1b).

## Testing and verification

| Area         | Evidence                                                                                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contract     | ADR linter passes on `api/openapi.yaml`. Every handler response and every contract example validates against its schema                                                                                                                                 |
| API          | Core handlers per resource and scenario; Operaton mapping with a mocked `fetch`; problem+json on Operaton failure; consent creation                                                                                                                     |
| Types        | `tsc --noEmit` passes with `strict`; `eslint --max-warnings 0`                                                                                                                                                                                          |
| Client       | Each zod schema accepts the contract's examples and rejects a broken response                                                                                                                                                                           |
| Pages        | One test per page: the filled state from a contract example, the error state, and no axe violations                                                                                                                                                     |
| Walkthroughs | Playwright on the built site with the CSP: the three scenarios, Dakisolatie to consent, the error state; axe on every page; no CSP violations in the console. Part 4: consent → overview → detail → withdraw → withdrawn, by keyboard; the CSV download |
| Bundle       | No Operaton URL, `localhost:8081` or `demo:demo` in `dist/`                                                                                                                                                                                             |
| By hand      | The owner completes Dakisolatie → aannemer → toestemming against local Operaton, then on the preview, desktop and mobile width, once by keyboard only                                                                                                   |

## Open questions

Answered in iteration 2: the deployment of the patched DMN to `operaton.open-regels.nl` (done,
version 22), and the Logius code conditions (received; see "What the Logius conditions mean
here" and issue #37).

1. **Breadcrumb versus title.** Breadcrumbs say `Kadaster`, `WOZ` and `Energielabel`; titles
   say `Kadastrale gegevens`, `WOZ-gegevens`, `Energielabel`. Built as designed.
2. **Placeholders.** `{Ingang LVG}`, `{intro}`, `{intro, algemene informatie}`, the FAQ items
   (`Label`), contact details per organisation, and all info-button texts need copy from G&B.
3. **Energy label scale.** The design shows seven classes (A–G). Dutch dwelling labels run from
   A++++ to G. Built with seven blocks; a class above A shows as A with its full name in text.
4. **Kadaster links.** The five linked rights and mortgage items point to paid Kadaster
   products. Which URLs, and does the citizen leave MijnOverheid there?
5. **Consent direction.** The wireframes start at the contractor; this design starts in
   MijnOverheid. Does DvTP allow a citizen-initiated consent, and is MijnOverheid the right
   place for it, given that GBO names only the consent portal (S02)?
6. **Contractor list.** Which contractors may the government offer, in what order, and on
   what basis? Ratings are dropped.
7. **Saving assumptions.** Answered in part on 1 December 2026: DMN version 23 calculates the
   subsidy and the saving (see "DMN"). The degree days, useful heat per m³ and gas price are
   sandbox assumptions; which values should a real advice use, and who maintains them?
8. **Citizen identity and authentication.** How does MijnOverheid identify the citizen to LVG
   (BSN or pseudonym), and how does it authenticate (Digikoppeling with mTLS, OAuth client
   credentials)? For the Logius intake.
9. **AI policy.** Logius currently does not allow AI use for its code and has not decided the
   policy for partners (code conditions 14.3). This decides how the port in #37 can be built.
   For the Logius intake.
10. **Intake and namespace.** The intake (code conditions 14.1) assigns the extension's
    namespace and route (`/wonen/...`) and settles its place in the navigation. Not yet
    scheduled.
11. **Figma access.** The owner's account has view rights only. Editor access for
    steven.gort@ictu.nl lets later iterations read the frames directly.
12. **Desktop landing page.** The Figma export lacks it; the deck's version is used.
13. **Consent store per instance.** The mock keeps new consents and withdrawals in the memory of
    one API instance. If Azure runs a second instance, 8c and Beheer gegevens can miss a consent
    or a withdrawal, and a restart forgets them. Acceptable for the sandbox, and the frame says
    so (Part 4). A persistent store (Azure Table Storage) is issue #56, an owner decision; a
    real consent registry (DvTP) removes the question. Since Task 30a each browser tab has its
    own sandbox, so visitors no longer see each other's consents.
14. **Consent texts.** The short summary and the legal text on 8b are mock copy. DvTP or the
    provider has to deliver the real wording.
15. **Consent statuses and the log.** The status names, the log texts and the AVG text after
    withdrawing are mock copy in B1 (Part 4). Which events does the real log (LDV, FR-31) show,
    and in what words? For G&B and DvTP.
16. **Export.** CSV only; FR-20 also names PDF. Is the browser's print to PDF enough?
17. **A roof that is already better than a target.** For such a target, DMN version 23 gives a
    negative extra thickness and negative costs (found in Task 30b). No mock roof reaches it, so
    the pages never show it; a real roof could. Should the decision leave out targets at or
    below the current R-value? It is the DMN's to decide, not the API's or the page's.
