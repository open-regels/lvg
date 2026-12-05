import assert from 'node:assert/strict';
import { test } from 'node:test';

import { zoekVerboden } from './check-bundle.mjs';

const bestand = (tekst) => [{ pad: 'dist/assets/index.js', tekst }];

test('altcha is a hit when feedback is off', () => {
  const hits = zoekVerboden(bestand('x altcha y'), false);
  assert.deepEqual(hits, [{ pad: 'dist/assets/index.js', waarde: 'altcha' }]);
});

test('altcha is no hit when feedback is on', () => {
  assert.deepEqual(zoekVerboden(bestand('x altcha y'), true), []);
});

test('GITLAB_ is a hit either way', () => {
  for (const aan of [true, false]) {
    const hits = zoekVerboden(bestand('process GITLAB_TOKEN'), aan);
    assert.ok(hits.some((hit) => hit.waarde === 'GITLAB_'));
  }
});

test('git.open-regels.nl is a hit either way', () => {
  for (const aan of [true, false]) {
    assert.equal(zoekVerboden(bestand('https://git.open-regels.nl'), aan).length, 1);
  }
});

test('the old forbidden strings are still hits', () => {
  assert.equal(zoekVerboden(bestand('localhost:8081'), true).length, 1);
});
