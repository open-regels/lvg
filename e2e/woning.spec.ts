// From the list to the property and each of its detail pages, and back: by the breadcrumb on
// desktop, by the back link on mobile. Only one of the two is visible per viewport, and
// Playwright's role locators skip hidden elements, so one locator covers both.
import type { Page } from '@playwright/test';

import { ADVIES_BEREKEND, expect, expectAccessible, test } from './support';

const ADRES_KORT = 'Voorbeeldlaan 73 B';

const terugNaarWoning = (page: Page) =>
  page.getByRole('link', { name: ADRES_KORT, exact: true }).click();

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('lvg-scenario', 'drie-woningen'));
});

test('the property summary and its three detail pages, accessibly', async ({ page }) => {
  await page.goto('/nl/wonen/koopwoningen');
  await page.getByRole('list', { name: 'Uw gebouwen:' }).getByRole('link').first().click();

  await expect(page.getByRole('heading', { level: 1, name: ADRES_KORT })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Veelgestelde vragen' })).toBeVisible();
  await expectAccessible(page);

  for (const [link, titel] of [
    [/Bekijk kadastrale gegevens/, 'Kadastrale gegevens'],
    [/Bekijk WOZ-gegevens/, 'WOZ-gegevens'],
    [/Bekijk energielabel/, 'Energielabel'],
  ] as const) {
    await page.getByRole('link', { name: link }).click();
    await expect(page.getByRole('heading', { level: 1, name: titel })).toBeVisible();
    await expectAccessible(page);

    await terugNaarWoning(page);
    await expect(page.getByRole('heading', { level: 1, name: ADRES_KORT })).toBeVisible();
  }
});

// Each property has its own roof, so its own outcome of the decision (version 23).
for (const [id, adres, advies] of [
  ['w-7f3a', 'Voorbeeldlaan 73 B', 'R 8,0'],
  ['w-2c91', 'Straatnaam 23', 'R 8,0'],
  ['w-b04e', 'Regenboogweg 9', 'R 6,0'],
] as const) {
  test(`the energy label page of ${adres} leads to its roof insulation advice`, async ({
    page,
  }) => {
    await page.goto(`/nl/wonen/koopwoningen/${id}/energielabel`);

    await expect(page.getByRole('heading', { name: 'Uw woning verduurzamen' })).toBeVisible();
    await page.getByRole('link', { name: /Bekijk advies dakisolatie/ }).click();

    await expect(
      page.getByRole('heading', { level: 3, name: `Wij adviseren isolatie tot ${advies}.` })
    ).toBeVisible(ADVIES_BEREKEND);
    await expect(
      page.getByRole('link', { name: 'Offerte aanvragen bij een aannemer' })
    ).toBeVisible();
    await expectAccessible(page);
  });
}
