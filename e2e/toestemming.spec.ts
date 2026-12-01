// The consent flow with the real API, by keyboard only: from Dakisolatie to a contractor, the
// consent and its confirmation; and refusing, back to Dakisolatie with the message. Each step is
// checked with axe; CSP violations fail the test, as in every walkthrough. Elements get focus
// through the keyboard (Tab, or focus on a control), and are operated with Space and Enter.
import { expect, expectAccessible, test } from './support';

const DAK = '/nl/wonen/koopwoningen/w-7f3a/energielabel/dakisolatie';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('lvg-scenario', 'een-woning'));
  await page.goto(DAK);
  await expect(page.getByRole('heading', { level: 1, name: 'Dakisolatie' })).toBeVisible();
});

test('from Dakisolatie to a given consent, by keyboard', async ({ page }) => {
  await page.getByRole('link', { name: 'Offerte aanvragen bij een aannemer' }).focus();
  await page.keyboard.press('Enter');

  // 8a: without a choice the page asks for one and puts focus on the group.
  await expect(page.getByRole('heading', { level: 1, name: 'Kies een aannemer' })).toBeVisible();
  await expectAccessible(page);
  await page.getByRole('button', { name: 'Volgende' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Kies een aannemer.')).toBeVisible();
  const eerste = page.getByRole('radio', { name: 'IsolatieGroep Rotterdam' });
  await expect(eerste).toBeFocused();
  await page.keyboard.press('Space');
  await expect(eerste).toBeChecked();
  await page.getByRole('button', { name: 'Volgende' }).focus();
  await page.keyboard.press('Enter');

  // 8b: the consent form; the button waits for the read checkbox.
  await expect(
    page.getByRole('heading', { level: 1, name: 'Toestemming voor het delen van uw gegevens' })
  ).toBeVisible();
  await expect(page).toHaveURL(/\/toestemming\?aannemer=a-91d2$/);
  await expectAccessible(page);
  const geven = page.getByRole('button', { name: 'Toestemming geven' });
  await expect(geven).toBeDisabled();
  await page.getByRole('checkbox', { name: /Ik heb gelezen/ }).focus();
  await page.keyboard.press('Space');
  await expect(geven).toBeEnabled();
  await page.keyboard.press('Tab');
  await expect(geven).toBeFocused();
  await page.keyboard.press('Enter');

  // 8c: the confirmation with its reference.
  await expect(page.getByRole('heading', { level: 1, name: 'Toestemming gegeven' })).toBeVisible();
  await expect(page).toHaveURL(/\/toestemming\/TS-[\w-]+$/);
  await expect(
    page.getByText('IsolatieGroep Rotterdam kan uw gegevens nu ophalen om een offerte te maken.')
  ).toBeVisible();
  await expect(page.getByText(/^TS-/)).toBeVisible();
  await expectAccessible(page);
});

test('refusing shares nothing and returns to Dakisolatie with a message', async ({ page }) => {
  await page.goto(`${DAK}/toestemming?aannemer=a-91d2`);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Toestemming voor het delen van uw gegevens' })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Weigeren' }).focus();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('heading', { level: 1, name: 'Dakisolatie' })).toBeVisible();
  await expect(page.getByText('U heeft geen gegevens gedeeld.')).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${DAK}$`));
  await expectAccessible(page);
});

test('without a known contractor the consent step sends the citizen to the choice', async ({
  page,
}) => {
  await page.goto(`${DAK}/toestemming?aannemer=a-onbekend`);

  await expect(page.getByRole('heading', { level: 1, name: 'Kies een aannemer' })).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${DAK}/aannemer$`));
});
