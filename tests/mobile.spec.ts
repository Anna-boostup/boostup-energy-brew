import { test, expect } from './fixtures';

test.describe('Mobile UI & Checkout Audit', () => {
    // We target mobile devices specifically
    test.use({ viewport: { width: 390, height: 844 }, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.1.2 Mobile/15E148 Safari/604.1' });

    test('should navigate via hamburger menu and open cart', async ({ page }) => {
        await page.goto('/', { timeout: 60000 });

        // 1. Test Mobile Navigation (podporuje jak přímo viditelné odkazy v liště, tak případné hamburger menu)
        const menuBtn = page.locator('button[aria-label="Otevřít menu"]');
        if ((await menuBtn.count()) > 0 && (await menuBtn.isVisible())) {
            await menuBtn.click();
            const closeBtn = page.locator('button[aria-label="Zavřít menu"]');
            await expect(closeBtn).toBeVisible();
            const shopLink = page.locator('nav a').filter({ hasText: /produkty|příchutě/i, visible: true }).first();
            await expect(shopLink).toBeVisible();
            await closeBtn.click();
        } else {
            const visibleNavLink = page.locator('[data-site-header] nav a').filter({ hasText: /příchutě/i }).first();
            await expect(visibleNavLink).toBeVisible();
        }

        // 2. Add an item to the cart to ensure the checkout button is rendered
        const heroBuyBtn = page.getByTestId('add-to-cart-hero-btn');
        await expect(heroBuyBtn).toBeVisible();
        await heroBuyBtn.click();
        
        // Wait for visual feedback of item added
        await page.waitForTimeout(2000); 

        // 3. Test Mobile Cart Access - open if not already auto-opened
        const checkoutBtn = page.getByTestId('cart-drawer-checkout-btn');
        if (!(await checkoutBtn.isVisible())) {
            const cartBtn = page.getByTestId('header-cart-btn').filter({ visible: true }).first();
            await expect(cartBtn).toBeVisible({ timeout: 10000 });
            await cartBtn.click({ force: true });
        }

        // Verify cart drawer is open
        await checkoutBtn.waitFor({ state: 'visible', timeout: 20000 });
        await expect(checkoutBtn).toBeVisible();
    });

    test('should complete mobile checkout flow and verify layout', async ({ page }) => {
        // 1. Add product to cart directly via URL or interaction
        await page.goto('/', { timeout: 60000 });
        const heroBuyBtn = page.getByTestId('add-to-cart-hero-btn');
        await heroBuyBtn.click();

        // 2. Go to checkout
        const checkoutBtn = page.getByTestId('cart-drawer-checkout-btn');
        await page.waitForTimeout(800);
        if (!(await checkoutBtn.isVisible())) {
            const cartBtn = page.getByTestId('header-cart-btn').filter({ visible: true }).first();
            await cartBtn.click({ force: true });
        }
        await checkoutBtn.waitFor({ state: 'visible', timeout: 15000 });
        await checkoutBtn.click();
        
        await expect(page).toHaveURL(/.*checkout/);

        // 3. Visual Regression Check (Snapshot) - SKIP IN CI
        if (!process.env.CI) {
            await expect(page).toHaveScreenshot('mobile-checkout-page.png', {
                fullPage: true,
                maxDiffPixelRatio: 0.2,
                animations: 'disabled'
            });
        } else {
            console.log('SKIPPING: Visual regression screenshot in CI environment');
        }

        // 4. Interaction Test: Form filling
        await page.fill('input[name="firstName"]', 'Mobilní');
        await page.fill('input[name="lastName"]', 'Tester');
        await page.fill('input[name="email"]', 'mobile-test@drinkboostup.cz');
        await page.fill('input[name="phone"]', '+420 600111222');

        // 5. Company Details (DIČ verification)
        const companyBtn = page.getByRole('button', { name: /firemní/i });
        if (await companyBtn.isVisible()) {
            await companyBtn.click();
            await page.fill('input[name="companyName"]', 'BoostUp Mobile Testing s.r.o.');
            await page.fill('input[name="ico"]', '12345678');
            await page.fill('input[name="dic"]', 'CZ12345678');
            
            // Verify DIČ is visible and filled
            await expect(page.locator('input[name="dic"]')).toBeVisible();
            await expect(page.locator('input[name="dic"]')).toHaveValue('CZ12345678');
        }

        // 6. Scroll check: Ensure the submit button is reachable and not clipped
        await page.getByTestId('checkout-terms').click(); // souhlas s VOP (povinné)
        const submitBtn = page.getByTestId('checkout-submit-btn');
        await submitBtn.scrollIntoViewIfNeeded();
        await expect(submitBtn).toBeVisible();
        await expect(submitBtn).toBeEnabled();
    });
});
