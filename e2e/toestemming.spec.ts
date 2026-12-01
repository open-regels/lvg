// The consent flow with the real API, by keyboard only: from Dakisolatie to a contractor, the
// consent and its confirmation; and refusing, back to Dakisolatie with the message. Each step is
// checked with axe; CSP violations fail the test, as in every walkthrough. Elements get focus
// through the keyboard (Tab, or focus on a control), and are operated with Space and Enter.
import { ADVIES_BEREKEND, expect, expectAccessible, test } from './support';

const DAK = '/nl/wonen/koopwoningen/w-7f3a/energielabel/dakisolatie';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('lvg-scenario', 'een-woning'));
  await page.goto(DAK);
  await expect(page.getByRole('heading', { level: 1, name: 'Dakisolatie' })).toBeVisible(
    ADVIES_BEREKEND
  );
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

  // The duration: the default on one line; Aanpassen opens the choices, 30 days changes the line.
  const stap = page.getByRole('region', {
    name: '2. Hoe lang mag het bedrijf de gegevens ophalen?',
  });
  await expect(stap).toContainText('14 dagen (standaard) · verloopt op');
  const aanpassen = stap.getByRole('button', { name: 'Aanpassen' });
  await aanpassen.focus();
  await page.keyboard.press('Enter');
  await expect(aanpassen).toHaveAttribute('aria-expanded', 'true');
  await stap.getByRole('radio', { name: '30 dagen' }).focus();
  await page.keyboard.press('Space');
  await expect(stap.getByRole('radio', { name: '30 dagen' })).toBeChecked();
  await expect(stap).toContainText('30 dagen · verloopt op');
  await expect(stap).not.toContainText('(standaard)');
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

  await expect(page.getByRole('heading', { level: 1, name: 'Dakisolatie' })).toBeVisible(
    ADVIES_BEREKEND
  );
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

test('on a phone the hint follows the read checkbox, and the buttons fill the width', async ({
  page,
}, info) => {
  test.skip(info.project.name !== 'mobiel', 'a mobile layout');
  await page.goto(`${DAK}/toestemming?aannemer=a-91d2`);
  await expect(
    page.getByRole('heading', { level: 1, name: 'Toestemming voor het delen van uw gegevens' })
  ).toBeVisible();

  const vinkje = page.getByRole('checkbox', { name: /Ik heb gelezen/ });
  const hint = page.getByText('Vink eerst aan dat u alles hebt gelezen.');
  const geven = page.getByRole('button', { name: 'Toestemming geven' });
  const weigeren = page.getByRole('button', { name: 'Weigeren' });

  // In the DOM, and on screen: checkbox, hint, then the buttons, primary first.
  const volgorde = await page.evaluate(() => {
    const vink = document.querySelector('input[type="checkbox"]:not([name])');
    const tekst = [...document.querySelectorAll('span')].find((s) =>
      s.textContent?.startsWith('Vink eerst aan')
    );
    return Boolean(
      vink && tekst && vink.compareDocumentPosition(tekst) & Node.DOCUMENT_POSITION_FOLLOWING
    );
  });
  expect(volgorde).toBe(true);
  const [v, h, g, w] = await Promise.all(
    [vinkje, hint, geven, weigeren].map((l) => l.boundingBox())
  );
  expect(h!.y).toBeGreaterThan(v!.y);
  expect(g!.y).toBeGreaterThan(h!.y);
  expect(w!.y).toBeGreaterThan(g!.y);

  const kaart = await page.locator('main section').first().boundingBox();
  expect(g!.width).toBeGreaterThan(kaart!.width * 0.75);
  expect(w!.width).toBeCloseTo(g!.width, 0);
});
