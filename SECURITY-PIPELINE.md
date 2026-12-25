# Pipeline supply-chain posture

Policy: nothing a pipeline downloads or runs may float. Use a commit hash, digest
or exact version wherever one exists. `lvg` is a sandbox, so this follows
`ttl-editor` in a lighter form. `main` is the stable release.

## Manual prerequisites

- The Renovate GitHub App must have access to `open-regels/lvg`. The
  repository moved from `sgort/lvg` on 5 December 2026; the organisation's
  Renovate installation covers all its repositories.
- Dependabot alerts must be enabled. Renovate's fast route for security fixes
  depends on them.
- Secret scanning and push protection must be enabled. Transferring the
  repository to another owner switches both off, so check them after any move.
- `SEMGREP_APP_TOKEN` must be set as a repository secret.
- The issue labels `security` and `ci` must exist for the daily dependency audit, and
  `dependencies` for the quarterly dependency review.
- `lockfile-review` must stay in the `acc supply-chain gate` ruleset, or the register gate
  reports but blocks nothing (see "New dependencies: the register gate"). It is in since
  28 November 2026.

## Pinned

| Dependency                     | Pin                                        | Version | Maintained by                                  |
| ------------------------------ | ------------------------------------------ | ------- | ---------------------------------------------- |
| `actions/checkout`             | `3d3c42e5aac5ba805825da76410c181273ba90b1` | v7.0.1  | Renovate                                       |
| `actions/setup-node`           | `949feb2413d6458794dcd2491c4babbbce0c15c1` | v7.1.0  | Renovate                                       |
| `actions/upload-artifact`      | `cf430e030ddbb5b0abf93d22962f4752f3646cd9` | v7.0.2  | Renovate                                       |
| `zizmorcore/zizmor-action`     | `45d7276c9ca790aabd705e31ca99c6185c3e76dd` | v0.8.1  | Renovate                                       |
| `Azure/static-web-apps-deploy` | `4d27395796ac319302594769cfe812bd207490b1` | v1      | manual, because Renovate would pick a 2021 tag |
| zizmor (the audit tool)        | `version: '1.29.0'` in `zizmor.yml`        | 1.29.0  | Renovate; merge the action update first        |
| semgrep                        | `semgrep==1.176.1` in `semgrep.yml`        | 1.176.1 | manual                                         |
| renovate config validator      | `renovate@44.50.3` in `zizmor.yml`         | 44.50.3 | manual                                         |
| npm dependencies               | `package-lock.json` integrity hashes       | 3       | Renovate                                       |
| LVG API dependencies           | `api/package-lock.json` integrity hashes   | 3       | Renovate                                       |
| API Design Rules ruleset       | vendored as `api/.spectral.yaml`           | dated   | manual, refreshed each iteration (runbook)     |

`npm run check-supply-chain` compares this table with the workflows and resolves
each hash against GitHub. When Renovate updates an action, update its row on the
same branch before merging.

## Checks

| Check                  | Workflow                | Covers                                                                                                                                                   |
| ---------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `audit`                | `zizmor.yml`            | Workflow analysis, Renovate config, lockfile, format, signatures, pins                                                                                   |
| `scan`                 | `semgrep.yml`           | Semgrep Code and Supply Chain                                                                                                                            |
| `Build and deploy ACC` | `azure-lvg-acc.yml`     | Lint, type-check, tests, the API contract and tests, the build and the bundle check, the Playwright walkthroughs, skipped for documentation-only changes |
| `lockfile-review`      | `zizmor.yml`            | What a pull request changes in either lockfile or `package.json`, and the dependency register gate on it; see "New dependencies: the register gate"      |
| `release-sbom`         | `sbom.yml`              | The release SBOMs of both projects: strict on the release pull request, present on a promotion; not a merge check                                        |
| `dependency-audit`     | `dependency-audit.yml`  | Daily audit of `acc` and `main`; not a merge check                                                                                                       |
| `dependency-review`    | `dependency-review.yml` | Quarterly maintenance review of both projects' direct dependencies, as an issue labelled `dependencies`; never fails, not a merge check                  |

Required checks match by job name, so renaming a job means updating the rulesets.

**Playwright's browser.** The deploy workflows run `npx playwright install --with-deps chromium`, which downloads Chromium from Playwright's CDN (and system libraries through apt) at the version `@playwright/test` in the lockfile pins. That download is outside npm's lockfile and signatures; it runs in CI only, and nothing from it is deployed. On failure the report is uploaded with `actions/upload-artifact`, pinned by commit SHA like the other actions.

**Install scripts.** npm runs no install script that `allowScripts` does not list. `sass` (since Part 2) brings the optional `@parcel/watcher`, whose script builds a native file watcher; it is not allowed and not needed, because Vite compiles Sass without `--watch`.

## The LVG API

`api/` is its own npm package, deployed as Azure Functions on Node 22 with the site.

- **Its own lockfile.** Both deploy workflows run `npm ci --prefix api`, so
  `api/package-lock.json` decides what the functions run. `api/.npmrc` carries the same
  14-day cooldown as the root, because npm reads `.npmrc` from the package being installed.
  Before deploying, `npm prune --omit=dev --prefix api` removes development tools, and the
  deploy uses `skip_api_build`, so Azure does not install anything itself.
- **The contract.** `npm run lint:contract` checks `api/openapi.yaml` against the API
  Design Rules. The ruleset is vendored in `api/.spectral.yaml`, so CI fetches no rules
  from the network; its first line records the source and download date.
- **The bundle check.** `npm run check-bundle` runs after the build and fails when `dist/`
  contains `localhost:8081`, `demo:demo` or `operaton.open-regels.nl`: no Operaton address or
  login reaches the browser (complete since plan Task 19).
- **The Content-Security-Policy.** Both Static Web Apps send a strict policy from
  `globalHeaders` in `public/staticwebapp.config.json` (`style-src 'self'`, no `unsafe-inline`
  or `unsafe-eval`), with `X-Content-Type-Options: nosniff` and `Referrer-Policy: same-origin`.
  `vite preview` sends the same headers (`vite/swaHeadersPlugin.js`), so a page that breaks the
  policy fails locally first. The LUX components' run-time style injection is moved into a
  stylesheet at build time (`vite/luxCssPlugin.js`).
- **Logs.** The API logs the name of an error only (`TypeError`, `Error`), never its message
  or stack: once real sources replace the mocks, a message can hold a URL with an address or
  a BAG id. A missing `OPERATON_BASE_URL` on Azure is logged once, by name.
- **Both lockfiles.** Since 28 November 2026 the lockfile review, the register gate, the
  quarterly review and the release SBOM each handle `api/package-lock.json` as a project of
  its own, with its own register (`api/dependency-register.json`) and its own SBOM.
- **Feedback, on acc only** (contract 1.8.0). The test band's feedback form creates an issue in
  the GitLab project `showcases/lvg`. Two dependencies came with it, each in its register:
  `altcha` (front-end, the proof-of-work widget, loaded from the feedback chunk only, so the
  stable build does not contain it) and `altcha-lib` (API, verifies the signed challenge,
  from `altcha-lib/v1`). The API calls GitLab (`GITLAB_BASE_URL`, default
  `https://git.open-regels.nl`) with a project access token, Reporter role and scope `api`,
  kept in the app setting `GITLAB_TOKEN`; it never reaches the browser. `npm run
check-bundle` fails when `dist/` contains `git.open-regels.nl` or `GITLAB_` in any build,
  and `Feedback geven`, `/feedback` or `altcha` in the stable build. The operations answer
  404 unless `LVG_OMGEVING` is `acc` or `lokaal`. The CSP is unchanged: the widget
  and its worker load from `'self'`, and previews of screenshots use `data:` URLs. The API
  logs status codes and error names only, never a name, address or description, and neutralises
  GitLab quick actions and mentions in the tester's text, because the token has the rights to
  run them: a zero-width space goes before a `/` that starts a line and right after every `@`
  (GitLab's user reference needs a name character directly after the `@`).
- **Not yet covered.** The daily dependency audit and `audit:signatures` read the root
  lockfile only. For those two, the API's lockfile is covered by Renovate, Dependabot alerts
  and Semgrep Supply Chain.

## Branch rulesets

Rulesets are GitHub state, so this section records what a diff cannot show.

| Ruleset                 | ID         | Branch | Required checks                                            |
| ----------------------- | ---------- | ------ | ---------------------------------------------------------- |
| `acc supply-chain gate` | `27549985` | `acc`  | `audit`, `scan`, `Build and deploy ACC`, `lockfile-review` |
| `main promotion gate`   | `27549986` | `main` | `audit`, `scan`                                            |

Both require a pull request with zero approvals and merge commits only, and both
block branch deletion and force pushes. Neither has bypass actors.

`lockfile-review` was added to `acc supply-chain gate` by the owner on 28 November 2026, after
#49, which brought the job, had run it once: a required check that has never reported blocks
every pull request. `release-sbom` and `dependency-review` are not made required, as in the
other repositories.

If semgrep.dev is unreachable or `SEMGREP_APP_TOKEN` is revoked, `scan` fails and
merges stop until the repository owner edits the rulesets.

`require_extra_approval_for_unattributed_changes` is `true` on `acc` and `false` on
`main`, as in `ttl-editor`, `linked-data-explorer` and `ronl-business-api`. GitHub
documents it as one extra approval when Copilot opens a pull request without a human
collaborator and a non-zero approval count is required. Neither ruleset requires
approvals, so the difference is kept for consistency across the repositories. If a
Copilot pull request into `acc` is ever blocked despite passing its checks, look here
first.

A pull request that is retargeted to `acc` gets no new `Build and deploy ACC` run,
because retargeting does not trigger that workflow. If the check stays on
"Expected", run `gh pr close <number> && gh pr reopen <number>`, or push a commit.

## Dependency audit rule

The audit fails on a high or critical advisory in shipped dependencies.
Development-only findings are reported without failing it.

On 18 November 2026 the development tree carries GHSA-fc5q-39xc-vjpf in
`picomatch`, through Vite, Tailwind and `lint-staged`. No patched release exists
yet.

## New dependencies: the register gate

A new dependency should be assessed before it arrives, not after. The criteria are
linked-data-explorer's
[`docs/dependency-criteria.md`](https://github.com/sgort/linked-data-explorer/blob/acc/docs/dependency-criteria.md),
shared by every repository that runs this pipeline (ICTU recommendations 1 and 6). Since 28
November 2026 they are checked here too, and block: `lockfile-review` is a required check on
`acc` (see "Branch rulesets").

**Two projects, two registers.** LVG has two npm projects, each with its own lockfile, and a
register spells a root manifest `(root)`, which both would claim. So each project has its own
register:

| Project | Lockfile                | Register                       |
| ------- | ----------------------- | ------------------------------ |
| app     | `package-lock.json`     | `dependency-register.json`     |
| api     | `api/package-lock.json` | `api/dependency-register.json` |

`lockfile-review.json` holds the policy both share: the licence allow-list and the 14-day
cooldown (`minReleaseAgeDays`). The allow-list is the permissive set the other repositories
share, plus `EUPL-1.2`, added by the owner on 28 November 2026: it is the EU's open-source
licence, used by the LUX and Utrecht design-system packages LVG runs on, so an update to them
should not prompt a review each time. LUX's custom `SEE LICENSE IN LICENSE.md` and MPL-2.0
stay off on purpose, so a new one gets looked at.

Every new **direct** dependency needs an entry in its project's register in the same pull
request: a verdict and a reason for each of the six criteria, the version assessed, and an
outcome. Both registers started empty. LVG never had the checklist the other repositories
used before the gate, so there was no dependency that had arrived "unassessed under the
checklist" to record afterwards; what was already here is covered by the quarterly review.

**What runs.** The `lockfile-review` job in `zizmor.yml` makes two passes, one per project.
Each first checks its register, even when its project is unchanged, so a broken register
fails at once rather than at the next dependency change. Then `scripts/lockfile-diff.mjs`
compares the lockfile with the base and with `package.json`, and
`scripts/dependency-gate.mjs` checks every new direct dependency in `package.json` against
its register entry, and every added or changed version against the cooldown and the hash the
registry publishes. The gate gathers its own evidence from the npm registry, the GitHub API
and the lockfile: an entry may not claim a criterion holds that the evidence says does not,
every unmet criterion and `needed` need a sentence, the assessed major must match the locked
one, and a cited issue must be open. A pass whose lockfile and `package.json` are unchanged
ends there. The job fails on the worse of the two passes, so neither lockfile can get
through while the other blocks.

Besides the register and the cooldown, the job fails on the following, and no override
covers these:

- a package whose address is not the npm registry's tarball of exactly that name and
  version, or that has no integrity hash. Only a package inside the tarball of another one,
  which lists it in `bundleDependencies`, may be without both;
- another address, hash or `bundleDependencies` for a version that was already there, or a
  hash or `bundleDependencies` of a new version that differs from what the registry
  publishes;
- a link to anything but a directory of the project that the lockfile describes, or a
  package with a lockfile of its own;
- a third npm lockfile, or an `npm-shrinkwrap.json`, anywhere in the repository;
- a `package.json`, lockfile, register or `lockfile-review.json` that is not a regular file
  in git, but a symbolic link for example;
- dependencies in a `package.json` that differ from the copy of them in the lockfile.

New install scripts, new aliases (a package under another name), new links and downgrades
are listed for the reviewer and do not fail the check.

The results go into one pull-request comment (`<!-- lockfile-review -->`), posted by a
separate `lockfile-review-comment` job that holds the write token and runs no repository
code. The comment opens with one verdict line per project, then a section for each project
that changed. When the job stops before it has a report, the comment says that the review
could not run and links to the job log. A long comment is cut from the end, so the verdicts
at the top always survive. The licence allow-list only prompts a review; it does not fail the check.

**The ways through.** There is no label a person can set and no bypass.

- A person's urgent fix goes through a committed override that cites an open issue (an
  issue, not a pull request): `"status": "override"` for a dependency still to be assessed,
  a `cooldownOverrides` entry for a version that is too young.
- Renovate's security pull requests pass by themselves: the author is `renovate[bot]`, the
  `security` label is on the pull request, and the GitHub API's history shows `renovate[bot]`
  adding it. Renovate labels a pull request a second or so after opening it, so the gate waits
  up to 60 seconds for the labels. The workflow deliberately does not run on `labeled`: a
  pull request opened with labels would start two runs on one commit, and with no concurrency
  group in `zizmor.yml` every check would run twice.

Each young version let through is logged under _Cooldown exceptions_ in the comment and the
job summary. The quarterly review lists open overrides, replacements and the previous
quarter's security exceptions, per register, until they are dealt with.

**The required check.** The gate blocks because `lockfile-review` is a required check on
`acc`, in the `acc supply-chain gate` ruleset since 28 November 2026 (see "Branch rulesets").
Proof: throwaway pull request #50 added a dependency to `api/` without an entry and failed the
check.

**Known limits.** The job runs the pull request's own copy of the gate, and the rulesets
require no approvals, so a pull request can weaken the gate by editing it; the diff shows
that. The job reviews exactly two lockfiles, `.` and `api/`, and fails on a third until it is
added to the loop.

## Release SBOM

ICTU recommendation 10 asks for an SBOM of every released version, kept analysable: when an
advisory lands against something that shipped months ago, the question is what that version
contained, and only a document written at the time can answer it. That needs a version per
release, which LVG did not have until 28 November 2026.

**The version.** CalVer, `YYYY.MM.patch`, the same sequence as the other repositories, set by
hand in the root `package.json` and `package-lock.json` in the release pull request before each
promotion (`docs/runbook.md`, "Release"); the first release moves the root from 1.0.0. That is
the product version, and the yellow stand-in header shows it as
`v<version> · build <sha> · #<run>`: the version says which release, the SHA and run number
which build of it. Never `npm version`: it coerces the number to strict SemVer and writes
`2026.08.3` as `2026.8.3`.

`api/` keeps its own SemVer. Its version (1.8.0 today) is the API contract version: the
`API-Version` header sends it, `npm run test:api` requires it to equal `api/openapi.yaml`'s
`info.version`, and `api/README.md` ("Versiebeleid") governs it. Writing a CalVer number into it
would tell API clients the contract had changed when it had not, so a release leaves it alone.

**Two files per release**, CycloneDX, production dependencies only, read from the lockfile
without installing:

- `docs/sbom/property-dashboard-<version>.cdx.json` for the app;
- `api/docs/sbom/lvg-api-<contract version>.cdx.json` for the API.

A release regenerates both. When `api/package-lock.json` has moved since the api file was
written, the release pull request changes it and the strict check covers it; when the contract
version itself moves (an API release under `api/README.md`'s policy), its SBOM gets a new file
name.

`npm run sbom` writes both and `npm run sbom:check` checks both; `scripts/write-sbom.mjs` is
the same file as in ttl-editor.

**Two checks, of different strength**, in the `release-sbom` job of `sbom.yml`:

- On the release pull request, the strict `--check`, for each project whose SBOM file the
  pull request adds or changes: the file must match its lockfile exactly. It runs again on
  every push to the pull request, so a rebase is checked too.
- On the push to `main`, `--verify-release` for both: a missing file fails, a file that has
  drifted from the lockfile is a warning. A promotion carries every commit merged into `acc`
  since the release, so the lockfile may have moved while the committed document is still the
  right one for the version.

Both documents are also uploaded as an artifact, which a scanner can fetch without a
checkout. GitHub keeps artifacts for 90 days at most, so the committed copy is the durable
one. `release-sbom` is not a required check.

**Generate it with the npm that `sbom.yml`'s Node bundles.** The workflow pins Node 24.22.2,
which bundles npm 11.19.1, the same as `.nvmrc`. A different npm can write a different
document from the same lockfile, and the strict check on the release pull request then fails
on a file that is otherwise correct (ronl-business-api, #384 there). When Renovate moves the
Node pin in `sbom.yml`, move `.nvmrc` with it.

## Semgrep findings we accept, and why

Semgrep Supply Chain findings have no inline suppression. They are triaged in the
Semgrep UI with a comment, and the platform's API does not return that comment
(sgort/iou-architectuur#132). **This table is the record**: each row is the reason,
and the comment in the UI repeats it. A finding marked ignored in the UI without a
row here is a gap.

Last triaged on 18 November 2026, from the export of `main` at `6405f8f` and the
findings of `acc` at `1ef7b82`.

| Package (version) | Advisory                                              | Semgrep finding IDs             | Decision              | Reason                                                                                                                                                                                                                                                                                         | Revisit when                                                            |
| ----------------- | ----------------------------------------------------- | ------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `picomatch` 2.3.2 | ReDoS through repeated extglobs (GHSA-fc5q-39xc-vjpf) | acc 1088397281, main 1088402222 | accepted, 18 Nov 2026 | Development only, through Tailwind's file matching, and not in the shipped bundle. Exploiting it needs an attacker-controlled glob pattern; the patterns here come from this repository's own configuration. No patched release exists. Dependabot #3 was dismissed automatically.             | `picomatch` publishes a fix that Tailwind's dependencies can resolve to |
| `picomatch` 4.0.7 | ReDoS through repeated extglobs (GHSA-fc5q-39xc-vjpf) | acc 1088397280, main 1088402221 | accepted, 18 Nov 2026 | Development only, through Vite, `tinyglobby` and `lint-staged`, and not in the shipped bundle. Exploiting it needs an attacker-controlled glob pattern; the patterns here come from this repository's own configuration. No patched release exists. Dependabot #3 was dismissed automatically. | `picomatch` publishes a fix                                             |

Not in the table, because they are fixed rather than accepted: `glob` 10.5.0
(GHSA-3g3m-2fjr-6pw4) and `minimatch` 9.0.9 (GHSA-g3hv-75wg-m249). Updating `sucrase`
to 3.35.1 removes both from the dependency tree.

## Leftover previews

GitHub does not run `pull_request` workflows while a pull request has a merge
conflict, including its `closed` event, so a preview can outlive its pull request.
`LVG-Demo-MO-acc` is on the Free tier with three preview slots. When they are full,
`Build and deploy ACC` fails and merges into `acc` stop.

To recover:

1. Run `npm run check-previews`.
2. Review each orphan it lists.
3. Run the `az staticwebapp environment delete` command it prints.
4. Re-run the failed check on the blocked pull request.

If there are no orphans, the slots are held by open pull requests. Merge or close
one of them, then re-run the failed check.

Renovate is limited to two open pull requests to leave room in this pool.

## Deliberately left out

These parts of the `ttl-editor` pipeline are not used here:

- **The GitLab mirror.** LVG has no `gitlab` remote.
- **A changelog with a release command** (`/bump-release`). LVG's release is a small pull
  request that sets the version and commits the SBOMs (`docs/runbook.md`, "Release"). A
  changelog and a command can follow later without reworking that
  (`docs/superpowers/specs/2026-11-28-dependency-register-gate-design.md`, approach (a)).

The SBOM workflow, the quarterly dependency review and the lockfile review job were left out
at first too, to get the first release running quickly. They were adopted on 28 November
2026, together with a version number per release, when LVG took on the IOU metrics.
