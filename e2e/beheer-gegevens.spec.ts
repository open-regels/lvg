// Beheer gegevens with the real API: the overview, the detail of a consent, withdrawing it by
// keyboard, the CSV download, and the sandbox per browser tab with "Opnieuw beginnen". Each
// step is checked with axe; CSP violations fail the test.
//
// Every Playwright test has its own browser context, so its own sandbox session (Task 30a):
// the tests see the delivered history plus only their own changes, and can count exactly.
import { readFile } from 'node:fs/promises';

import { type Page } from '@playwright/test';

import { expect, expectAccessible, test } from './support';

const DAK = '/nl/wonen/koopwoningen/w-7f3a/energielabel/dakisolatie';
const BEHEER = '/nl/wonen/beheer-gegevens';
const BOM = String.fromCharCode(0xfeff);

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
const rijen = (page: Page) => overzicht(page).getByRole('listitem').getByRole('link');

async function naarOverzicht(page: Page) {
  await page.goto(BEHEER);
  await expect(page.getByRole('heading', { level: 1, name: 'Beheer gegevens' })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('lvg-scenario', 'een-woning'));
});

test('from Wonen to the overview: four rows, five after giving a consent', async ({ page }) => {
  await page.goto('/nl/wonen');
  await page
    .getByRole('region', { name: 'Uw toestemmingen' })
    .getByRole('link', { name: /Beheer gegevens/ })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Beheer gegevens' })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${BEHEER}$`));
  await expect(rijen(page)).toHaveCount(4);
  await expectAccessible(page);

  const kenmerk = await geefToestemming(page);
  await page.getByRole('link', { name: 'Beheer gegevens' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Beheer gegevens' })).toBeVisible();
  await expect(rijen(page)).toHaveCount(5);
  await expect(rijen(page).first()).toHaveAttribute('href', `${BEHEER}/${kenmerk}`);
});

test('withdrawing a fetched consent by keyboard, with the AVG box', async ({ page }) => {
  await naarOverzicht(page);
  const rij = overzicht(page).locator('a[href$="-9003"]');
  await expect(rij).toContainText('Opgehaald · nog geldig');
  await rij.focus();
  await page.keyboard.press('Enter');

  // 10b: the consent, with its status, the shared data, the log and card 2.
  await expect(
    page.getByRole('heading', { level: 1, name: 'IsolatieGroep Rotterdam' })
  ).toBeVisible();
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

  // 10d: the confirmation, and the AVG box because the company already fetched data.
  await expect(
    page.getByRole('heading', { level: 1, name: 'Toestemming ingetrokken' })
  ).toBeVisible();
  await expect(page).toHaveURL(/-9003\/ingetrokken$/);
  const avg = page.getByRole('region', { name: 'Al opgehaalde gegevens verwijderen?' });
  await expect(avg).toBeVisible();
  await expect(
    avg.getByRole('link', { name: 'privacy@isolatiegroep-rotterdam.example' })
  ).toHaveAttribute('href', 'mailto:privacy@isolatiegroep-rotterdam.example');
  await expectAccessible(page);

  await page.getByRole('link', { name: /Naar Beheer gegevens/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Beheer gegevens' })).toBeVisible();
  await expect(overzicht(page).locator('a[href$="-9003"]')).toContainText('Ingetrokken');

  // The confirmation page cannot be opened again to withdraw twice.
  const pad = new URL(page.url()).pathname;
  const detail = await overzicht(page).locator('a[href$="-9003"]').getAttribute('href');
  await page.goto(`${detail}/intrekken`);
  await expect(page).toHaveURL(new RegExp(`${detail}$`));
  expect(pad).toBe(BEHEER);
});

test('downloads the overview as toestemmingen.csv', async ({ page }) => {
  const kenmerk = await geefToestemming(page);
  await naarOverzicht(page);

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Download overzicht \(CSV\)/ }).click(),
  ]);

  expect(download.suggestedFilename()).toBe('toestemmingen.csv');
  const tekst = (await readFile(await download.path(), 'utf8')).replace(BOM, '');
  const regels = tekst.trim().split(/\r?\n/);
  expect(regels[0]).toBe('Kenmerk;Bedrijf;Doel;Woning;Status;Gegeven op;Geldig tot;Ingetrokken op');
  expect(regels).toHaveLength(6);
  expect(regels[1]!.split(';')[0]).toBe(kenmerk);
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

test('Opnieuw beginnen brings back the history as delivered', async ({ page }) => {
  const kenmerk = await geefToestemming(page);
  await naarOverzicht(page);
  await overzicht(page).locator('a[href$="-9003"]').click();
  await page.getByRole('link', { name: 'Trek toestemming in' }).click();
  await page.getByRole('button', { name: 'Ja, trek mijn toestemming in' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Toestemming ingetrokken' })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Opnieuw beginnen' }).click();

  await expect(page).toHaveURL(/\/nl\/wonen$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await naarOverzicht(page);
  await expect(rijen(page)).toHaveCount(4);
  await expect(overzicht(page).locator(`a[href="${BEHEER}/${kenmerk}"]`)).toHaveCount(0);
  await expect(overzicht(page).locator('a[href$="-9003"]')).toContainText('Opgehaald · nog geldig');
  await page.goto(`${BEHEER}/${kenmerk}`);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Deze toestemming is niet gevonden' })
  ).toBeVisible();
});

test('another browser tab does not see the consents given here', async ({ browser, page }) => {
  const kenmerk = await geefToestemming(page);

  const ander = await browser.newContext();
  const tabblad = await ander.newPage();
  await tabblad.addInitScript(() => sessionStorage.setItem('lvg-scenario', 'een-woning'));
  await naarOverzicht(tabblad);

  await expect(rijen(tabblad)).toHaveCount(4);
  await expect(overzicht(tabblad).locator(`a[href="${BEHEER}/${kenmerk}"]`)).toHaveCount(0);
  await ander.close();
});
