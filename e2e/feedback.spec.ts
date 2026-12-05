// The feedback form in the test band (acc only), on the built site under the deployed CSP.
// Only the build with VITE_FEEDBACK=aan has the form; playwright.config.ts says which build ran.
// The widget's stylesheet and its SHA worker load from 'self', and it solves a challenge from
// the preview server's API (signed with the test key in playwright.config.ts). support.ts fails
// a test on any CSP violation.
import { expect, expectAccessible, test } from './support';

test('stable: the band has no feedback button', async ({ page }) => {
  test.skip(process.env.VITE_FEEDBACK === 'aan', 'This build has the feedback form.');

  await page.goto('/nl/wonen');

  await expect(page.getByRole('button', { name: 'Opnieuw beginnen' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Feedback' })).toHaveCount(0);
});

test('feedback on acc: open, fill, add a screenshot, send', async ({ page }) => {
  test.skip(process.env.VITE_FEEDBACK !== 'aan', 'This build has no feedback form.');

  await page.goto('/nl/wonen');
  await page.getByRole('button', { name: 'Feedback' }).click();

  const modal = page.getByRole('dialog', { name: 'Feedback geven' });
  await expect(modal).toBeVisible();

  // RBA's layout (owner, 5 December 2026): three numbered sections; name and email side by
  // side where they fit, stacked on a phone.
  for (const sectie of ['Over u', 'Uw feedback', 'Schermafbeeldingen (niet verplicht)']) {
    await expect(modal.getByRole('group', { name: sectie })).toBeVisible();
  }
  const naam = await modal.getByRole('textbox', { name: 'Naam' }).boundingBox();
  const email = await modal.getByRole('textbox', { name: 'E-mailadres' }).boundingBox();
  if (test.info().project.name === 'mobiel') {
    expect(email!.y).toBeGreaterThanOrEqual(naam!.y + naam!.height);
  } else {
    expect(email!.y).toBe(naam!.y);
  }

  await modal
    .getByLabel('Wat wilt u ons laten weten?')
    .fill('De pagina laadt, maar de knop is moeilijk te vinden.');
  await modal.getByLabel('Schermafbeeldingen').setInputFiles('e2e/fixtures/schermafbeelding.png');
  await expect(modal.getByRole('img', { name: 'schermafbeelding.png' })).toBeVisible();

  // Sending needs the ALTCHA check first.
  const versturen = modal.getByRole('button', { name: 'Versturen' });
  await expect(versturen).toBeDisabled();
  await expect(modal.getByText('Zet eerst een vinkje bij de controle hierboven.')).toBeVisible();

  // The check must be visible as a box with a checkbox in it, not just its label. The build
  // once lowered the widget's light-dark() colours into values the browser rejected, which
  // left both without a border (5 December 2026).
  const widget = modal.locator('altcha-widget');
  const vakje = widget.getByRole('checkbox', { name: 'Ik ben geen robot' });
  for (const element of [vakje, widget.locator('.altcha-main')]) {
    await expect(element).toHaveCSS('border-top-style', 'solid');
    expect(
      await element.evaluate((e) => parseFloat(getComputedStyle(e).borderTopWidth))
    ).toBeGreaterThan(0);
  }
  await vakje.click();
  await expect(widget.locator('[data-state="verified"]')).toBeVisible({ timeout: 15_000 });
  await expect(versturen).toBeEnabled();

  await expectAccessible(page);

  // GitLab is not configured in the preview server, so the API answers 503.
  await versturen.click();
  const alert = modal.getByRole('alert');
  await expect(alert).toContainText('Probeer het later opnieuw.');

  await expectAccessible(page);
});
