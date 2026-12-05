#!/usr/bin/env node
// check-bundle.mjs: fails when dist/ contains details that must stay on the server.
//
// The LVG API is the only part that talks to Operaton; its address and login never belong
// in what the browser downloads. Run after `npm run build`.
//
// Phased, as agreed on 19 November 2026 (plan, Task 9): until the old page left the bundle
// (plan Task 17) it called the public Operaton itself. Since Task 19 the check also covers
// `operaton.open-regels.nl`: no Operaton address reaches the browser.
//
// The git server address and the GITLAB_ settings belong to the feedback API alone, so they are
// forbidden in every build. The feedback form itself (its text, route and captcha) is allowed
// only in a build made with VITE_FEEDBACK=aan, the acceptance build.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = 'dist';
const FORBIDDEN = [
  'localhost:8081',
  'demo:demo',
  'operaton.open-regels.nl',
  'git.open-regels.nl',
  'GITLAB_',
];
const FEEDBACK_VERBODEN = ['Feedback geven', '/feedback', 'altcha'];

/**
 * The forbidden strings found in the given files: `bestanden` are `{ pad, tekst }`, and the
 * feedback strings count too unless `feedbackAan`.
 */
export const zoekVerboden = (bestanden, feedbackAan) => {
  const verboden = feedbackAan ? FORBIDDEN : [...FORBIDDEN, ...FEEDBACK_VERBODEN];
  return bestanden.flatMap(({ pad, tekst }) =>
    verboden.filter((waarde) => tekst.includes(waarde)).map((waarde) => ({ pad, waarde }))
  );
};

const files = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : [path];
  });

function main() {
  const feedbackAan = process.env.VITE_FEEDBACK === 'aan';

  let list;
  try {
    list = files(DIST);
  } catch {
    console.error(`check-bundle: ${DIST}/ not found. Run npm run build first.`);
    process.exit(1);
  }

  const hits = zoekVerboden(
    list.map((pad) => ({ pad, tekst: readFileSync(pad, 'latin1') })),
    feedbackAan
  );

  if (hits.length > 0) {
    for (const { pad, waarde } of hits)
      console.error(`check-bundle: ${relative('.', pad)} contains ${waarde}`);
    process.exit(1);
  }

  const verboden = feedbackAan ? FORBIDDEN : [...FORBIDDEN, ...FEEDBACK_VERBODEN];
  console.log(
    `check-bundle: ${list.length} files in ${DIST}/, none contains ${verboden.join(' or ')}.`
  );
}

// Run as a command, not when a test imports zoekVerboden.
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) main();
