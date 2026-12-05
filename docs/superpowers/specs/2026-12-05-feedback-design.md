# Feedback from the test band: design

Date: 5 December 2026. Status: approved by the owner, 5 December 2026.

## Intent

People who try the LVG sandbox on acc should be able to tell the team what they ran into
without leaving the page: a short description and, above all, screenshots. The owner reads the
feedback in one place and turns what needs work into GitHub issues by hand.

**Feedback lives on acc only, never on the stable release.** Gathering feedback is what acc is
for (owner, 5 December 2026). The code reaches `main` with every release promotion, like all
code. It is switched off when stable is built, so the stable site has no button and no
feedback code in its bundle, and its API refuses the endpoints (owner agreed, 5 December
2026).

Without screenshots the feature has little value (owner, 5 December 2026). That is why the
feedback goes to GitLab, which accepts uploads through its API, and not to GitHub, which has no
API for issue attachments.

## Goals

- A "Feedback" button in the test band, next to "Opnieuw beginnen".
- The button opens a modal with a form: name and email (both optional), a description
  (required) and up to five screenshots.
- On submit, the LVG API creates an issue in the GitLab mirror `showcases/lvg` on
  `git.open-regels.nl`, with the screenshots uploaded to that project and shown inline.
- The issue carries the context needed to reproduce: page, scenario, build, environment, browser.
- On the stable release, the feature is absent, both in the front-end bundle and in the API.

## Non-goals

- `/bump-release` and keeping the GitLab mirror in sync. That is separate work. The mirror
  already exists, and `acc` is synced.
- Creating GitHub issues from feedback. The owner does that by hand.
- Feedback on the pages that go to Logius. The button lives in the stand-in frame only, which
  is "geen onderdeel van de oplevering".

## Anti-goals

- **Loosening the Content-Security-Policy** to make a widget work.
- **Leaking the token to the browser.** The GitLab token, project and base URL never appear in
  `dist/`.
- **Personal data in URLs, logs or browser storage.** Name and email go only into the GitLab
  issue body. The API never logs them, nor the description.
- **A draft kept in `sessionStorage`**, as RBA does. LVG never keeps personal data in browser
  storage, and the form is short.

## Constraints

- The rules in `CLAUDE.md` apply in full: contract first, zod in `src/api/`, layers, strict CSP,
  `problem+json` with `burgerActie`, frame separation, B1 Dutch copy, WCAG 2.2 AA with axe in
  every test, Playwright walkthrough.
- `api/` runs on Node 22. The hosts pass the request body to the core as **text**
  (`api/src/functions/lvg.js`, `vite/lvgApiPlugin.js`), so a binary multipart body would not
  survive.
- New dependencies follow the 14-day cooldown and go into the dependency register.
- Only the owner sets app settings on the Static Web Apps.

## Approaches considered

1. **A separate GitHub assets repo.** The API commits screenshots to it and links them from an
   issue in `open-regels/lvg`. No new Azure resource, but images stay in git history, and it
   takes a second repo and a broader token.
2. **Azure Blob Storage for the images, with the issue on GitHub.** Images are easy to delete,
   but this means a new storage account and SDK dependency, all for the owner to run.
3. **GitLab, chosen by the owner.** GitLab's `/uploads` endpoint and its issues API, as RBA's
   `POST /v1/public/feedback` already does. It is proven, and uploads are native. The GitLab
   mirror is the home for feedback. The work that follows from it is tracked on GitHub.

Ruled out: base64 images in an issue body (GitHub strips `data:` images), gists (no binary
files), and GitHub's own drag-and-drop upload (browser session only, no API).

## Design

### Where it appears

The `Feedback` button sits in the band of `StandInFrame`, right after `Opnieuw beginnen`, with
the same styling. It shows whenever the band shows **and** the build has feedback switched on.
It does not depend on `scenarioKeuze`. With `?kader=uit` there is no band and no button.

### Acc only: the build-time switch

- **Front-end.** The build variable `VITE_FEEDBACK=aan` is set only in the build step of
  `.github/workflows/azure-lvg-acc.yml`, next to `VITE_SITE_URL`. That workflow also builds
  the PR previews into acc. `azure-lvg-stable.yml` does not set it. The band renders the
  button only when `import.meta.env.VITE_FEEDBACK === 'aan'`. The feedback modal and the
  ALTCHA widget are loaded with a dynamic `import()` inside that condition, so Vite leaves
  them out of a build without the flag: no feedback chunk, no ALTCHA code, no
  `/feedback` path. The check belongs in the frame and is read from `src/lib/` like
  `getBuildInfo()`. It is configuration, not business logic.
- **API.** Both feedback operations answer `404` (problem+json) unless the app setting
  `LVG_OMGEVING` is `acc` or `lokaal`. Stable sets `stable`. A missing setting also means
  `404`, so the API fails closed. The stable app gets no `GITLAB_TOKEN` and no
  `ALTCHA_HMAC_KEY`.
- **Contract.** There is one contract for both environments. The operations stay in
  `openapi.yaml` and are described as "alleen beschikbaar in de acceptatieomgeving", with the
  `404` documented.
- **Proof on the stable build.** `scripts/check-bundle.mjs` gets a check that runs when
  `VITE_FEEDBACK` is not `aan`. It fails if `dist/` contains `Feedback geven`, `/feedback`
  or `altcha`. The stable workflow runs `check-bundle` after its build, so a stable build
  carrying feedback fails.
- **Local.** `npm run dev` gets feedback when the owner sets `VITE_FEEDBACK=aan` and
  `LVG_OMGEVING=lokaal`. Without them, local behaves like stable.

### The modal

A native `<dialog>` opened with `showModal()`, which gives focus trapping, Esc and the backdrop
without an extra library. A local component lives in `src/frame/` with an SCSS module on
`--lux-*` tokens, and uses LUX form components where LUX has them. Focus goes to the dialog's
heading on open and back to the `Feedback` button on close.

Copy (B1). The builder may polish the wording; the owner reviews it with the visual check.

- Heading: **Feedback geven**
- Intro: "Wat viel u op? Beschrijf wat u deed en wat u zag. Een schermafbeelding helpt ons
  veel."
- `Naam` (optional)
- `E-mailadres` (optional), hint: "Alleen als u wilt dat wij contact met u opnemen."
- `Wat wilt u ons laten weten?` (required)
- `Schermafbeeldingen` (optional), hint: "Plak (Ctrl+V), sleep of kies maximaal 5
  afbeeldingen."
- Notice above the button: "Wat u hier invult, ziet alleen het LVG-team."
- Buttons: `Versturen` (primary) and `Annuleren`
- Success: "Bedankt. Uw feedback is ontvangen onder nummer {iid}." with a `Sluiten` button. No
  link: testers cannot open the GitLab project.
- Error: the `title` and `burgerActie` of the problem, in an alert inside the modal. What was
  typed stays.

Screenshots:

- Paste, drag-and-drop or a file picker. Images only, at most 5.
- Each one is scaled down **in the browser** to at most 1600 px on the longest side, via a
  canvas, and re-encoded: PNG stays PNG, everything else becomes JPEG at quality 0.85.
- If an image is still over the per-image cap (about 2 MB, see the contract), it is
  re-encoded as JPEG at 0.85. If it is still too large, the longest side is halved until it
  fits. A pasted screenshot is therefore always accepted, with no extra message (my call,
  because screenshots are the point of the feature).
- Thumbnails show with a remove button that has an accessible name ("Verwijder {bestandsnaam}").
- Previews use the downscaled image as a `data:` URL, which `img-src` already allows. Do not
  use `URL.createObjectURL`: `blob:` is not in the policy, and the policy does not change.

Validation happens in the browser only for the required description and the file limits. The
API checks again.

### The modal's layout (owner, 5 December 2026)

After the first visual check on the pull request preview, the owner asked for the form to follow
RBA's layout (`IouFeedbackSection.tsx`). The content and behaviour above stay; the layout
changes. The owner declined RBA's `Organisatie` and `Functie` fields: the contract does not
change.

```
Feedback geven
Wat viel u op? Beschrijf wat u deed en wat u zag. Schermafbeeldingen kunt u plakken of slepen
in het vak hieronder.

┌ (1) Over u ──────────────────────────────────────┐
│ Naam              E-mailadres                    │
│ [__________]      [__________]                   │
│                   Alleen als u wilt dat wij …    │
└──────────────────────────────────────────────────┘
┌ (2) Uw feedback ─────────────────────────────────┐
│ Wat wilt u ons laten weten? *                    │
│ [ Beschrijf zo precies mogelijk wat u deed …   ] │
└──────────────────────────────────────────────────┘
┌ (3) Schermafbeeldingen (niet verplicht) ─────────┐
│ Plak (Ctrl+V), sleep of kies maximaal 5 …        │
│ ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐       │
│   Plak, sleep of kies bestanden                  │
│ └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘       │
│ [thumbnails]                                     │
└──────────────────────────────────────────────────┘
[☐ Ik ben geen robot]
[Versturen] [Annuleren]   Wat u hier invult, ziet alleen het LVG-team.
Zet eerst een vinkje bij de controle hierboven.
* Dit veld is verplicht.
```

- **Three numbered sections as cards.** Each is a `fieldset` whose `legend` holds a round
  number badge and the section title, so a screen reader announces the group. The card has a
  LUX border and radius, and a header band in `--lux-color-background-subdued`. The number is
  decorative (`aria-hidden`); the legend's text is the title.
- **Intro** becomes: "Wat viel u op? Beschrijf wat u deed en wat u zag. Schermafbeeldingen
  kunt u plakken of slepen in het vak hieronder."
- **Section titles:** `Over u`, `Uw feedback`, `Schermafbeeldingen (niet verplicht)`.
- **Name and email side by side** from a width where both fit (a container or media query
  on LUX breakpoints); on a phone they stack.
- **Required field:** the description's label ends with ` *`, the asterisk `aria-hidden`.
  The field keeps `required`, so assistive technology hears "verplicht". One line under the
  buttons explains it: "* Dit veld is verplicht." (WCAG 3.3.2: the asterisk alone is not
  enough).
- **Placeholder** in the description: "Beschrijf zo precies mogelijk wat u deed en wat u zag."
  The label stays visible; the placeholder adds nothing the label must carry.
- **The drop zone** is a large dashed area inside section 3. Its text reads "Plak, sleep of
  **kies bestanden**", where "kies bestanden" is a real `<button>` styled as a link that opens
  the file picker. The native file input is visually hidden but keeps its label
  ("Schermafbeeldingen") and stays reachable for the walkthroughs and assistive technology
  through that button. While a file is dragged over it, the zone is highlighted (a class set
  on `dragenter`/`dragover`, removed on `dragleave`/`drop`). Paste keeps working anywhere in
  the dialog.
- **The notice** "Wat u hier invult, ziet alleen het LVG-team." moves next to the buttons, as
  in RBA; on a phone it wraps below them. The "vinkje" hint stays directly under the buttons.
- **The ALTCHA widget** keeps its own box, aligned with the cards' left edge.

All of it in `Feedback.module.scss` on `--lux-*` tokens; no new dependency, no `style`
attributes.

### Context sent with every submission

Collected in the click handler, never while rendering:

- `pagina`: `location.pathname` (woning ids are opaque, so this is not personal data)
- `scenario`: the current scenario
- `build`: the label and SHA that `BuildLine` shows (`getBuildInfo()`)
- `site`: the site host (`getSiteHost(getSiteUrl())`). This is for information only; see
  below.
- `browser`: `navigator.userAgent`

The environment label is **not** taken from the browser. `getSiteUrl()` falls back to the
stable host locally and in the e2e build, and anyone posting directly could set it. The API
reads it from the app setting `LVG_OMGEVING` instead. Only `acc` and `lokaal` get this far:
see "Acc only". The `LVG_` prefix already reaches the API in dev and preview through `devApiEnv` (my
call).

### The contract: `POST /feedback`

In `api/openapi.yaml`, under a new tag `Testomgeving`, whose description states that the
operation belongs to the stand-in sandbox and not to the pages for Logius. It is a minor
version bump (1.7.0 to 1.8.0) per `api/README.md`, with a `CHANGELOG.md` entry.

The request is `application/json`, not multipart, because the hosts pass bodies as text:

```yaml
FeedbackMelding:
  required: [beschrijving, context]
  properties:
    naam: { type: string, maxLength: 100 }
    email: { type: string, format: email, maxLength: 200 }
    beschrijving: { type: string, minLength: 1, maxLength: 5000 }
    schermafbeeldingen:
      type: array
      maxItems: 5
      items:
        required: [bestandsnaam, mediatype, inhoud]
        properties:
          bestandsnaam: { type: string, maxLength: 200 }
          mediatype: { type: string, enum: [image/png, image/jpeg] }
          inhoud: { type: string, format: byte, maxLength: 2800000 } # base64, ~2 MB
    context:
      required: [pagina, scenario, build, site, browser]
      properties: { pagina, scenario, build, site, browser } # strings, each with maxLength
    altcha: { type: string } # see "Spam protection"
```

Responses:

- `201`, with `{ "nummer": 12 }`, the GitLab issue `iid`.
- `400`, when the input is invalid: "Controleer wat u heeft ingevuld."
- `413`, when the body is too large: "Verklein of verwijder een schermafbeelding."
- `429`, when spam protection or the limits reject the request.
- `503`, when GitLab is not configured or not reachable: "Probeer het later opnieuw."

All errors are `application/problem+json` with `burgerActie`, in Dutch. The response carries
no `web_url`.

A zod schema for the request and the response goes in `src/api/schemas.ts`, and a function
`stuurFeedback` goes in `src/api/client.ts`. Only `src/api/` fetches.

### The API handler

`api/src/resources/feedback.js`, routed as `operationId: createFeedback`.

1. Parse and validate the JSON against the contract, and check each `inhoud` decodes to a
   PNG/JPEG matching its `mediatype` (magic bytes).
2. Verify spam protection (below).
3. Read `GITLAB_TOKEN`, `GITLAB_PROJECT_PATH` (`showcases/lvg`, URL-encoded by the handler) and
   `GITLAB_BASE_URL` (default `https://git.open-regels.nl`) through `envOf(request)`. If token
   or path is missing, answer 503.
4. Upload each screenshot with `POST /api/v4/projects/{id}/uploads`, using Node 22's built-in
   `fetch`, `FormData` and `Blob`, so there is no new dependency. Collect the returned
   `markdown`.
5. Create the issue with `POST /api/v4/projects/{id}/issues`:
   - title: `[Feedback] ` plus the first 60 characters of the description;
   - labels: `Feedback` and the environment from `LVG_OMGEVING` (`acc` or `lokaal`);
   - body: a table with Naam, E-mailadres (`—` when empty), Datum, Omgeving, Site, Pagina,
     Scenario, Build and Browser, then the description, then the screenshots. User text is put in
     the body as-is. GitLab sanitises Markdown, and the project is internal.
6. Answer 201 `{ nummer: iid }`.

Timeouts are 15 s per upload and 10 s for the issue. On failure the API logs only the status
and the GitLab error code, never the body, name, email or description.

Locally, without a token, the endpoint answers 503. The front-end shows that as a normal
error, which is enough for development. Tests mock `fetch`.

**PR previews post as `acc`** (corrected 5 December 2026). Previews into acc are built with the
flag, so they show the button. This paragraph first assumed that app settings belong to the
production environment only and are not copied to preview environments, so a preview would answer
`404`. Task 3 checked the Azure documentation
([Configure application settings](https://learn.microsoft.com/en-us/azure/static-web-apps/application-settings),
recorded under Task 3 in the plan): application settings "are copied to staging and production
environments". A preview therefore has `LVG_OMGEVING=acc` and the GitLab settings, and its
feedback is posted labelled `acc`, which is acceptable. The owner can confirm in the portal under
Environment variables.

### Spam protection

The endpoint is public and writes to GitLab, so it needs protection.

**First choice: ALTCHA, as in RBA.** That is `altcha-lib` in `api/`, the `altcha` widget in the
front-end, and a `GET /feedback/uitdaging` operation in the contract that returns the challenge.
It needs `ALTCHA_HMAC_KEY` as an app setting.

**A missing key fails closed** (my call, unlike RBA). If `GITLAB_TOKEN` is set but
`ALTCHA_HMAC_KEY` is not, both `GET /feedback/uitdaging` and `POST /feedback` answer 503. A
forgotten setting then leaves the form unusable, not open. With neither set (local, previews),
the challenge endpoint also answers 503, and the widget shows its error state.

**The spike and the e2e run with a test key.** `devApiEnv` in `vite/lvgApiPlugin.js` gets the
`ALTCHA_` prefix added (not `GITLAB_`: dev and e2e never post to GitLab). The Playwright
config sets a fixed test key. This way the walkthrough really runs the widget's styles and
worker under the CSP, which is the risk the spike is meant to retire.

**Risk:** our CSP is `script-src 'self'; style-src 'self'`, and it allows no `blob:` workers.
The default ALTCHA widget injects styles and may start a worker from a blob. ALTCHA ships a
build for strict CSP, with external CSS and a worker served from `'self'`.

**Plan task 1 is a spike** that proves the widget runs under the policy in
`public/staticwebapp.config.json`, in the Playwright preview, with no console CSP violations.

**Fallback if the spike fails:** no ALTCHA. Use a hidden honeypot field instead (filled means
answer 201 without creating an issue), plus a minimum fill time sent along by the form (under
3 s rejected), on top of the size and count limits. Even then, the policy does not change.

The serverless host cannot hold a reliable in-memory rate limit. A per-instance limit (10 per
15 minutes per client IP, from `x-forwarded-for`) is added anyway as a cheap brake, and is
documented as best effort.

### Body size

The total JSON body is capped at 12 MB, which covers 5 × ~2 MB images as base64. Larger
bodies get a 413 problem from the core, before parsing.

**Builder: verify** that the Static Web Apps managed-function request size limit allows this.
If it does not, lower the per-image cap and the downscale size to fit, and record the numbers
in the plan.

### Settings the owner sets

On the **acc** Static Web App only:

- `LVG_OMGEVING`: `acc`
- `GITLAB_TOKEN`: a project access token on `showcases/lvg`, role Reporter, scope `api`.
  Reporter can create issues and uploads, but cannot push code.
- `GITLAB_PROJECT_PATH`: `showcases/lvg`
- `GITLAB_BASE_URL`: optional; the default is right.
- `ALTCHA_HMAC_KEY`: a random secret. Only if the spike succeeds.

On the **stable** Static Web App:

- `LVG_OMGEVING`: `stable`. This is optional, because a missing value also switches feedback
  off, but it states the intent.
- No GitLab and no ALTCHA settings.

The label `Feedback` exists or is created in `showcases/lvg`. The labels `acc` and `lokaal` are
created automatically by GitLab on first use.

### Tests

- **API:** handler tests with `fetch` mocked. They cover `404` when `LVG_OMGEVING` is `stable`
  or missing, validation, magic-byte checks, 503 without configuration, the shape of the upload and issue calls, labels, that no personal
  data is logged, and that responses validate against the contract.
- **Front-end:** component tests for the modal with axe. They cover open and close, focus,
  required description, limits, remove, success and error states, and that nothing is written
  to storage.
- **Downscaling:** unit test with a stubbed canvas.
- **E2E:** a walkthrough that opens the modal, fills it, adds a screenshot and submits against
  the preview server's API with GitLab unset. The walkthrough solves the ALTCHA with the test
  key, then expects the 503 error state, because GitLab is not configured. It runs axe and
  checks there are no CSP violations. It never posts to the real GitLab.
  - The walkthrough runs against a build with `VITE_FEEDBACK=aan`, and the Playwright
    `webServer` env sets `LVG_OMGEVING=lokaal` and the test key.
  - The builder makes sure the build Playwright serves has the flag, both locally (an npm
    script) and in CI.
  - The existing walkthroughs keep passing whether or not the flag is set.
- **Frame:** a test that the band has no `Feedback` button when the flag is off.
- **`check-bundle`:**
  - add `git.open-regels.nl` and `GITLAB_` to the forbidden strings, for every build;
  - when the flag is off, also forbid the feedback strings (see "Acc only"), and run it in
    the stable workflow.

### Documentation

- `api/README.md`: the app settings, and that feedback is acc only.
- `api/CHANGELOG.md`: the 1.8.0 entry.
- `SECURITY-PIPELINE.md`: the new dependency, if ALTCHA is used.
- The runbook: how feedback reaches `showcases/lvg`.

## Left to the builder

- The exact component split inside `src/frame/`.
- Fine wording of the B1 copy, within the meaning above.
- How the per-instance rate limit is stored.
- The exact `maxLength` values on the context fields.
