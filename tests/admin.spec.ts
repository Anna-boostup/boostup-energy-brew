import { test, expect } from './fixtures';

test.describe('E-shop Customer-Only Access for Admin Role', () => {
  test('admin user has no admin menu, lands on customer account, and /admin returns 404', async ({ page }) => {
    const email = process.env.TEST_ADMIN_EMAIL;
    const password = process.env.TEST_ADMIN_PASSWORD;

    if (!email || !password) {
      test.skip(true, 'Admin credentials not provided in environment variables');
      return;
    }

    // 1. Homepage header must NOT expose Admin Menu or /admin links
    await page.goto('/', { waitUntil: 'load', timeout: 30000 });
    await expect(page.locator('[aria-label="Admin Menu"]')).toHaveCount(0);
    await expect(page.locator('a[href^="/admin"]')).toHaveCount(0);

    const profileLink = page
      .locator('header a[href="/account"], header a[href="/company-account"]')
      .filter({ visible: true })
      .first();
    await expect(profileLink).toBeVisible({ timeout: 15000 });

    // 2. Clicking profile icon (or visiting /login while authenticated) lands on customer/company account
    await profileLink.click();
    await expect(page).toHaveURL(/\/(account|company-account)/, { timeout: 20000 });
    await expect(page.locator('a[href^="/admin"]')).toHaveCount(0);

    // 3. Direct navigation to /admin shows 404 NotFound (all administration lives in boostup-crm)
    await page.goto('/admin', { waitUntil: 'load', timeout: 30000 });
    await expect(page.getByTestId('admin-page-title')).toHaveCount(0);
    await expect(page.locator('body')).toContainText(/404|nenalezena/i, { timeout: 15000 });
  });
});
