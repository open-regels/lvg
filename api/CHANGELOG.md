# Changelog

All notable changes to the LVG Wonen API. Versions follow the policy in `README.md`.

## 1.8.0

- A new tag, `Testomgeving`, for operations that exist only in the acceptance environment
  and are not part of the pages for Logius. They answer 404 unless the app setting
  `LVG_OMGEVING` is `acc` or `lokaal`; a missing setting also means 404.
- `GET /feedback/uitdaging` returns a signed ALTCHA challenge (protocol v1, `AltchaUitdaging`),
  valid for ten minutes, which the feedback form in the test band solves before it sends
  feedback. Without the app setting `ALTCHA_HMAC_KEY` it answers 503, so a forgotten key
  leaves the form closed rather than open.
- `POST /feedback` (`createFeedback`, request `FeedbackMelding`) turns a tester's feedback into
  an issue in the GitLab project `showcases/lvg`: up to five PNG or JPEG screenshots (base64,
  each at most 2,800,000 characters, checked on their first bytes) are uploaded first, then the
  issue is created with the labels `Feedback` and the environment. It answers 201 with
  `FeedbackOntvangen` (`nummer`, the issue's number), 400 for invalid input, 413 for a body
  over 12,000,000 characters, 429 when the ALTCHA solution does not verify or an address sent
  more than 10 messages in 15 minutes, and 503 when the ALTCHA key or the GitLab settings
  (`GITLAB_TOKEN`, `GITLAB_PROJECT_PATH`, optional `GITLAB_BASE_URL`) are missing or GitLab
  fails. ALTCHA v1 verification keeps no record of used solutions, so a solution can be sent
  again until it expires; the rate limit, per instance and best effort, is the brake on that.
- A `beschrijving` of only whitespace is invalid (`pattern: '\S'`) and gives 400.
- In the issue body, the tester's text (the description and every table cell) gets a
  zero-width space right after each `@` and before a `/` that starts a line. GitLab then runs
  no quick actions (`/label`, `/assign`, `/confidential` …) with the token's rights and
  mentions no one, since its user reference needs a name character directly after the `@`;
  the text reads the same.
- All GitLab calls of one request share an overall deadline of 40 seconds, under the 45
  seconds Static Web Apps allow an API request; each call keeps its own timeout (15 s per
  upload, 10 s for the issue). When the deadline passes, the answer is 503 and no issue is
  created.
- The feedback operations have their own responses (`FeedbackOngeldig`, `FeedbackTeGroot`,
  `FeedbackGeweigerd`, `FeedbackNietBeschikbaar`); `ServiceUnavailable` no longer carries a
  feedback example.

## 1.7.0

- A sandbox per browser tab: the consent operations (`createToestemming`, `getToestemming`,
  `listToestemmingen`, `createIntrekking`) read the optional header `X-LVG-Sessie`, a random
  UUID that the front end creates per tab. Consents given and withdrawn are kept per session
  and scenario, so visitors of one instance no longer see each other's changes; a consent of
  another session answers 404. The id says nothing about the citizen, so the header is
  honoured in every environment. Without a valid UUID a request uses one shared sandbox.
- The store keeps at most 1,000 given consents and 1,000 withdrawals per instance; beyond
  that the oldest entry goes.

## 1.6.0

- `GET /toestemmingen` lists all of the citizen's consents, across properties, newest first:
  a mock history of four consents, dated from today so its four statuses hold on any day, plus
  the consents given in this instance. Each entry has its status (`actief`, `opgehaald`,
  `verlopen`, `ingetrokken`), the status text and the date that belongs to it. The action
  `download-overzicht` is there when the list is not empty.
- The same path with `Accept: text/csv` gives the overview as a CSV file: UTF-8 with a byte
  order mark, `;` as separator, dates as `jjjj-mm-dd`, and `Content-Disposition` with
  `toestemmingen.csv`. An `Accept` that allows neither JSON nor CSV gives 406.
- `POST /toestemmingen/{kenmerk}/intrekking` withdraws a consent (201, with the updated
  consent). A consent that is already withdrawn or expired gives 409 (`Conflict`), with what the
  citizen can do. Withdrawals live in memory, like new consents.
- `Toestemming` gains `status`, `statusTekst`, `datum`, `gegevenOp`, `logboek` (newest first),
  and, when they apply, `ingetrokkenOp` and `opgehaaldeGegevens` (when the company fetched data:
  the AVG explanation and a mock privacy contact on the `.example` domain). Its `acties` add
  `trek-in` for an active or fetched consent; `beheer-gegevens` now leads to the overview.
- `GET /wonen` adds the card `toestemmingen`; `GET /woningen/{woningId}` adds `acties` with
  `beheer-gegevens`.
- The examples of `getWoning`, `listToestemmingen` (JSON and CSV), `getToestemming`,
  `createToestemming` and `createIntrekking` are generated from the handlers.

## 1.5.0

- Every contractor in `GET /woningen/{woningId}/aannemers` carries its consent text
  (`toestemmingstekst`, required): `kort`, a one-line summary, and `juridisch`, the full text
  in paragraphs separated by a blank line, with the contractor's name filled in. Both are
  sample text for this sandbox, not reviewed by a lawyer, G&B or Logius.
- The roof insulation advice follows version 23 of the decision `bereken_isolatie_opties`. The
  API sends seven more inputs (the ISDE subsidy per m², its minimum Rd and roof area limits,
  heating degree days, useful heat per m³ of gas and the gas price), and `uitgangspunten`
  lists them. Subsidy and yearly saving now follow the roof instead of fixed amounts per
  option, and the recommended option is the cheapest one that qualifies for subsidy; when none
  does, no option is recommended.
- `terugverdientijdJaar` may be `null`: version 23 gives no payback time for an option that
  saves nothing. Clients that read it show no payback time in that case.
- The examples of `getDakisolatie`, `listAannemers`, `createToestemming` and `getToestemming`
  are generated from the handlers, with the values of decision version 23.

## 1.4.0

- Every `woning` reference (`WoningVerwijzing`) says how the citizen's list of koopwoningen
  behaves (`overzicht`, optional): `direct` for one property, otherwise `lijst`. With `direct`
  the property's pages leave out the step back to that list, which would only lead back to the
  same property.

## 1.3.0

- `GET /woningen/{woningId}` answers frequently asked questions about the property
  (`veelgesteldeVragen`, optional), for the FAQ card on the property summary.
- Mock content replaces the design placeholders (`{…}`) in every response: the landing
  cards' texts, the WOZ explanations, the ISDE link and explanation, the Kadaster product
  links, the contact websites and the frequently asked questions. The parcel map is offered as
  a download, and the aerial and street photos are drawn examples. All of it is mock content
  for this sandbox, not reviewed by G&B or the source holders.

## 1.2.1

- The default scenario is `een-woning` instead of `drie-woningen`: without a valid
  `X-LVG-Scenario` (and always where `LVG_SCENARIOS` is off, as on the stable release) the API
  answers for a citizen with one property. The contract states the default.

## 1.2.0

- `GET /woningen` answers frequently asked questions about koopwoningen
  (`veelgesteldeVragen`, optional), for the FAQ card on the Koopwoningen page. The questions are
  mock texts for this sandbox. Existing clients need no change.

## 1.1.0

Part 1b of the MijnOverheid Wonen plan, after Logius's code and authentication conditions of
11 November 2026, and the review findings in #35. Existing clients need no change.

- Every response in the contract has an example, validated by the API tests. The consent
  request has one too.
- `Advies` is bound to its status: a calculated advice always has `berekendOp`, `opties` and
  `uitgangspunten`; an unavailable advice always has a `melding`.
- The contract is readable in any language: `/openapi.json` no longer answers 406.
- The version policy is recorded in the contract and in `README.md`.
- Dates in the examples are quoted, so YAML 1.1 tools read them as strings, not timestamps.
- An `Accept-Language` header of only empty items means any language, as RFC 9110 says.
- The Rotterdam mock property has a fictional street, postcode, BAG id, parcel and WOZ number
  (#40). It was a real property.
- Fixes from #35: unreadable consent requests and paths, language negotiation per RFC 9110,
  a bounded consent store, a required Operaton setting on Azure, and error logs without
  request data.

## 1.0.0 — 19 November 2026

First version: the Wonen landing page, the citizen's properties with Kadaster, WOZ and energy
label data, roof insulation advice from Operaton, contractors, and a mocked consent.
