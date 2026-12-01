// Beheer gegevens with the real API: the overview, the detail of a consent, withdrawing it by
// keyboard, and the CSV download. Each step is checked with axe; CSP violations fail the test.
//
// The API keeps given and withdrawn consents in memory per scenario, shared by every walkthrough
// on the preview server (both viewports, in parallel, and later local runs on a reused server).
// So each test works only on a consent it gives itself, and asserts no exact totals (Task 30,
// agreed deviation).
import { readFile } from 'node:fs/promises';

import { type Page } from '@playwright/test';

import { expect, expectAccessible, test } from './support';

const DAK = '/nl/wonen/koopwoningen/w-7f3a/energielabel/dakisolatie';
const BEHEER = '/nl/wonen/beheer-gegevens';
const HISTORIE = /-900[1-4]$/;

/** Gives a consent to IsolatieGroep Rotterdam through 8b and returns its reference. */
async function geefToestemming(page: Page): Promise<string> {
  await page.goto(`${DAK}/toestemming?aannemer=a-91d2`);
  await page.getByRole('checkbox', { name: /Ik heb gelezen/ }).check();
  await page.getByRole('button', { name: 'Toestemming geven' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Toestemming gegeven' })).toBeVisible();
  const kenmerk = new URL(page.url()).pathname.split('/').pop()!;
  expect(kenmerk).toMatch(/^TS-/);
  return kenmerk;
}

const overzicht = (page: Page) => page.getByRole('region', { name: 'Toestemmingen aan bedrijven' });

async function hrefs(page: Page): Promise<string[]> {
  return overzicht(page)
    .getByRole('listitem')
    .getByRole('link')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('lvg-scenario', 'een-woning'));
});

test('from Wonen to the overview, with a new consent above the history', async ({ page }) => {
  const kenmerk = await geefToestemming(page);

  await page.goto('/nl/wonen');
  const kaart = page.getByRole('region', { name: 'Uw toestemmingen' });
  await kaart.getByRole('link', { name: /Beheer gegevens/ }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Beheer gegevens' })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${BEHEER}$`));
  const lijst = await hrefs(page);
  const eigen = lijst.indexOf(`${BEHEER}/${kenmerk}`);
  const historie = lijst.filter((href) => HISTORIE.test(href));
  expect(eigen).toBeGreaterThanOrEqual(0);
  expect(historie).toHaveLength(4);
  expect(eigen).toBeLessThan(lijst.findIndex((href) => HISTORIE.test(href)));
  await expectAccessible(page);
});

test('withdrawing a consent by keyboard', async ({ page }) => {
  const kenmerk = await geefToestemming(page);
  await page.goto(BEHEER);
  const rij = overzicht(page).locator(`a[href="${BEHEER}/${kenmerk}"]`);
  await expect(rij).toContainText('Actief · nog niet opgehaald');
  await rij.focus();
  await page.keyboard.press('Enter');

  // 10b: the consent, with its status, the shared data, the log and card 2.
  await expect(
    page.getByRole('heading', { level: 1, name: 'IsolatieGroep Rotterdam' })
  ).toBeVisible();
  await expect(page.getByText(kenmerk)).toBeVisible();
  await expect(page.getByRole('heading', { level: 3, name: 'Logboek' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('link', { name: 'Trek toestemming in' }).focus();
  await page.keyboard.press('Enter');

  // 10c: the question and the consequences; confirm with the primary button.
  await expect(
    page.getByRole('heading', { level: 1, name: 'Toestemming intrekken' })
  ).toBeVisible();
  await expect(
    page.getByText('Weet u zeker dat u uw toestemming voor IsolatieGroep Rotterdam wilt intrekken?')
  ).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Ja, trek mijn toestemming in' }).focus();
  await page.keyboard.press('Enter');

  // 10d: the confirmation. A consent given just now has no fetched data, so no AVG box.
  await expect(
    page.getByRole('heading', { level: 1, name: 'Toestemming ingetrokken' })
  ).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${BEHEER}/${kenmerk}/ingetrokken$`));
  await expect(page.getByText(kenmerk)).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Al opgehaalde gegevens verwijderen?' })
  ).toHaveCount(0);
  await expectAccessible(page);

  await page.getByRole('link', { name: /Naar Beheer gegevens/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Beheer gegevens' })).toBeVisible();
  await expect(overzicht(page).locator(`a[href="${BEHEER}/${kenmerk}"]`)).toContainText(
    'Ingetrokken'
  );

  // The confirmation page cannot be opened again to withdraw twice.
  await page.goto(`${BEHEER}/${kenmerk}/intrekken`);
  await expect(page).toHaveURL(new RegExp(`${BEHEER}/${kenmerk}$`));
});

test('downloads the overview as toestemmingen.csv', async ({ page }) => {
  const kenmerk = await geefToestemming(page);
  await page.goto(BEHEER);
  await expect(page.getByRole('heading', { level: 1, name: 'Beheer gegevens' })).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Download overzicht \(CSV\)/ }).click(),
  ]);

  expect(download.suggestedFilename()).toBe('toestemmingen.csv');
  const tekst = (await readFile(await download.path(), 'utf8')).replace(/^\uFEFF/, '');
  const regels = tekst.trim().split(/\r?\n/);
  expect(regels[0]).toBe('Kenmerk;Bedrijf;Doel;Woning;Status;Gegeven op;Geldig tot;Ingetrokken op');
  const kenmerken = regels.slice(1).map((regel) => regel.split(';')[0]!);
  expect(kenmerken).toContain(kenmerk);
  expect(kenmerken.filter((k) => HISTORIE.test(k))).toHaveLength(4);
});

test('without consents the overview says so and offers no download', async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('lvg-scenario', 'geen-woning'));
  await page.goto(BEHEER);

  await expect(page.getByRole('heading', { level: 1, name: 'Beheer gegevens' })).toBeVisible();
  await expect(
    page.getByText('U heeft nog geen toestemming gegeven aan een bedrijf.')
  ).toBeVisible();
  await expect(page.getByRole('button', { name: /Download overzicht/ })).toHaveCount(0);
  await expectAccessible(page);
});
