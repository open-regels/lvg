// The roof insulation advice: from the property through Energielabel to Dakisolatie, with the
// real API and the Operaton it is set up with (locally: version 23 on localhost:8081). And the
// page when Operaton is unavailable, from the contract's own example.
import { readFileSync } from 'node:fs';

import { parse } from 'yaml';

import { ADVIES_BEREKEND, expect, expectAccessible, test } from './support';

type Media = { examples?: Record<string, { value: unknown }> };
type Operation = {
  operationId?: string;
  responses: Record<string, { content?: Record<string, Media> }>;
};
type Contract = { paths: Record<string, Record<string, Operation>> };

/** An example of getDakisolatie from api/openapi.yaml, so the walkthrough and the API agree. */
function dakisolatieVoorbeeld(naam: string): unknown {
  const contract = parse(readFileSync('api/openapi.yaml', 'utf8')) as Contract;
  for (const pathItem of Object.values(contract.paths)) {
    for (const operation of Object.values(pathItem)) {
      if (operation.operationId !== 'getDakisolatie') continue;
      const voorbeeld = operation.responses['200']?.content?.['application/json']?.examples?.[naam];
      if (voorbeeld) return voorbeeld.value;
    }
  }
  throw new Error(`getDakisolatie has no example ${naam} in the contract`);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('lvg-scenario', 'een-woning'));
});

test('from the property to the roof insulation advice, accessibly', async ({ page }, info) => {
  await page.goto('/nl/wonen/koopwoningen/w-7f3a');
  await page.getByRole('link', { name: /Bekijk energielabel/ }).click();
  await page.getByRole('link', { name: /Bekijk advies dakisolatie/ }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Dakisolatie' })).toBeVisible(
    ADVIES_BEREKEND
  );
  await expect(
    page.getByRole('heading', { level: 3, name: 'Wij adviseren isolatie tot R 8,0.' })
  ).toBeVisible();

  // One comparison per viewport: the table from 768 px, the list below it.
  const tabel = page.getByRole('table', { name: 'Vergelijking van isolatie-opties voor uw dak' });
  const lijstKop = page.getByRole('heading', { level: 4, name: 'R 8,0 (aanbevolen)' });
  if (info.project.name === 'mobiel') {
    await expect(tabel).toBeHidden();
    await expect(lijstKop).toBeVisible();
  } else {
    await expect(tabel).toBeVisible();
    await expect(tabel.getByRole('rowheader', { name: 'R 8,0 (aanbevolen)' })).toBeVisible();
    await expect(lijstKop).toBeHidden();
  }

  await expect(
    page.getByRole('link', { name: 'Offerte aanvragen bij een aannemer' })
  ).toBeVisible();
  await expectAccessible(page);
});

test('explains what to do when the advice cannot be calculated', async ({ page }) => {
  await page.route('**/api/v1/woningen/*/dakisolatie', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'API-Version': '1.5.0', 'Content-Language': 'nl' },
      body: JSON.stringify(dakisolatieVoorbeeld('niet-beschikbaar')),
    })
  );
  await page.goto('/nl/wonen/koopwoningen/w-7f3a/energielabel/dakisolatie');

  await expect(page.getByRole('alert')).toContainText(
    'Wij kunnen het advies nu niet berekenen. Probeer het later opnieuw.'
  );
  await expect(page.getByText('U kunt nu geen offerte aanvragen via deze pagina.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Offerte aanvragen bij een aannemer' })).toHaveCount(
    0
  );
  await expectAccessible(page);
});
