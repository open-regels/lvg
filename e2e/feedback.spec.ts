// The feedback form in the test band (acc only), on the built site under the deployed CSP.
import { expect, test } from './support';

// Only the build with VITE_FEEDBACK=aan has the form; playwright.config.ts says which build ran.
test.skip(process.env.VITE_FEEDBACK !== 'aan', 'This build has no feedback form.');

// The spike of plan Task 2: the widget's stylesheet and its SHA worker load from 'self', and it
// solves a challenge from the preview server's API (signed with the test key in
// playwright.config.ts). support.ts fails the test on any CSP violation. It passed (desktop and
// mobile, 5 December 2026) with the widget mounted in the band for the spike; that mount is
// gone, and Task 5 mounts the widget in the feedback modal. Task 6 replaces this test with the
// walkthrough that opens the modal and solves the widget there.
test.fixme('the ALTCHA widget solves its challenge under the deployed CSP', async ({ page }) => {
  await page.goto('/nl/wonen');

  const widget = page.locator('altcha-widget');
  await widget.getByRole('checkbox', { name: 'Ik ben geen robot' }).click();

  await expect(widget.locator('[data-state="verified"]')).toBeVisible({ timeout: 15_000 });
  await expect(widget.getByText('Geverifieerd')).toBeVisible();
});
