// Test helper: takes the building data of a mock property away for one test. Every mock
// property has it since Task 30b, so the case without it lives in the tests only.
import { onTestFinished } from 'vitest';

import { mock } from '../src/mock/scenarios.js';

export function withoutRoofData(woningId) {
  const woning = mock.woningen[woningId];
  const { gebouwgegevens } = woning;
  woning.gebouwgegevens = null;
  onTestFinished(() => {
    woning.gebouwgegevens = gebouwgegevens;
  });
}
