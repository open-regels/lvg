We're starting Part 4 of the plan: design fixes to the Part 3 pages, then Beheer gegevens
(Tasks 28 to 31), on the branch `feat/beheer-gegevens` (the plan's Part 4 header).

Read in full before changing anything:

1. `CLAUDE.md`
2. `docs/superpowers/specs/2026-11-19-mijnoverheid-wonen-ux-design.md`: "While building
   Part 3", "Part 4, 1 December 2026", sections 7, 8, "Design fixes" and 10, the information
   architecture, "Contract additions for Part 4", the mock consent history, and open questions
   13 to 16
3. `docs/superpowers/plans/2026-11-19-mijnoverheid-wonen.md`: the global constraints and Part 4
4. `docs/runbook.md`
5. `docs/designs/part-4/`: open `reference.html` and look at every PNG. They show the target
   layout; the spec's text is leading where they differ.
6. `docs/Wireframes/toestemming-wireframes.html`: screens 1a, 1b, 1c and 2b, 2c

Work through the plan task by task with superpowers:subagent-driven-development (or
superpowers:executing-plans). Skip Task 23a, Step 7 (the owner's link-preview check, still open);
the first unchecked step for you is Task 28, Step 1. Confirm with me that this is where to
resume.

Pay attention to:

- **Layout, not only copy.** Part 3's first build followed the spec's text but not the
  wireframe's layout. For every page in this part, compare your result in the browser at
  1280 px and 375 px with its reference PNG before you ask to commit, and report any
  difference you kept and why.
- **No business logic in `src/`.** Statuses, the status order, which actions are offered,
  the date labels, the log and the AVG text all come from the API. The page may choose
  `gegevensset` or `gegevenssets` for the count; it may not compare dates.
- **Contract first** (Task 29, Step 1). If the ADR linter objects to the `intrekking`
  sub-resource or to the CSV representation, stop and ask.
- **The CSV download under the strict CSP.** Check in the walkthrough that the `blob:`
  download works with the policy as it is. If it does not, stop and ask; the policy is not
  changed.
- **The mock history follows the API's clock,** so the four statuses hold on any day and in
  the examples (clock at 19 November 2026).
- **New LUX components:** none are planned. If you reach for one, check it renders no
  `<style>` (the tests fail on it).

The rules in `CLAUDE.md` apply as always: ask before every commit, no Claude attribution
anywhere, no bypassed hooks, never start the dev server or run `npm ci`, and ask clarifying
questions one at a time with your recommendation. If the plan turns out to be wrong or
incomplete, stop and ask, and record an agreed deviation under its task.
