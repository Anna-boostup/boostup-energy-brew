import { test, expect } from './fixtures';

test.describe('Mobile Customer-Only Access for Admin Role', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('mobile header shows customer profile only and /admin returns 404', async ({ page }) => {
    const email = process.env.TEST_ADMIN_EMAIL;
    const password = process.env.TEST_ADMIN_PASSWORD;

    if (!email || !password) {
      test.skip(true, 'Admin credentials not provided in environment variables');
      return;
    }

    await page.goto('/', { waitUntil: 'load', timeout: 30000 });
    await expect(page.locator('[aria-label="Admin Menu"]')).toHaveCount(0);
    await expect(page.locator('a[href^="/admin"]')).toHaveCount(0);

    const profileLink = page
      .locator('header a[href="/account"], header a[href="/company-account"]')
      .filter({ visible: true })
      .first();
    await expect(profileLink).toBeVisible({ timeout: 15000 });

    const hasHorizontalScroll = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    );
    expect(hasHorizontalScroll).toBe(false);

    await page.goto('/admin/orders', { waitUntil: 'load', timeout: 30000 });
    await expect(page.getByTestId('admin-page-title')).toHaveCount(0);
    await expect(page.locator('body')).toContainText(/404|nenalezena/i, { timeout: 15000 });
  });
});
