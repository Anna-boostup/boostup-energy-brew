import { test, expect } from './fixtures';

test.describe('Frontend Smoke & Interactive Sections Test', () => {
  test('homepage should load with essential content', async ({ page }) => {
    page.on('console', (msg) => {
      console.log(`BROWSER [${msg.type()}]: ${msg.text()}`);
    });

    await page.goto('/', { timeout: 60000 });
    await expect(page).toHaveTitle(/BOOSTUP/i, { timeout: 30000 });

    const heroText = page.locator('h1');
    await expect(heroText.first()).toBeVisible({ timeout: 60000 });

    const visibleNav = page.locator('nav').filter({ visible: true }).first();
    const mobileMenuBtn = page.locator('button[aria-label*="menu" i]').first();
    const isNavVisible = (await visibleNav.count()) > 0 && (await visibleNav.isVisible());
    const isMobileToggleVisible = await mobileMenuBtn.isVisible();
    expect(isNavVisible || isMobileToggleVisible).toBe(true);
  });

  test('all 4 #kdy moment blocks respond to clicks without sticking and Community photos are clickable', async ({ page }) => {
    await page.goto('/', { timeout: 60000 });

    // 1. Sekce #kdy ("Ne víc kofeinu. Lepší průběh.") — všech 4 bloků musí jít otevřít i zavřít
    const kdySection = page.locator('#kdy');
    await kdySection.scrollIntoViewIfNeeded();
    const tiles = kdySection.locator('.moment-tile');
    await expect(tiles).toHaveCount(4);

    // Ve výchozím stavu je otevřený 2. blok ("Kreativní blok")
    await expect(tiles.nth(1)).toHaveAttribute('data-revealed', 'true');

    // Kliknutí na každý ze 4 bloků ho otevře (nikdy nezůstanou viset 2 otevřené bloky najednou)
    for (const idx of [0, 2, 3, 1]) {
      await tiles.nth(idx).click();
      await expect(tiles.nth(idx)).toHaveAttribute('data-revealed', 'true');
      await expect(kdySection.locator('.moment-tile[data-revealed="true"]')).toHaveCount(1);
    }

    // Opětovné kliknutí na otevřený blok ho zavře (žádné zaseknutí přes :focus)
    await tiles.nth(1).click();
    await expect(kdySection.locator('.moment-tile[data-revealed="true"]')).toHaveCount(0);

    // 2. Sekce Komunita ("BoostUp v akci.") — 1. fotka začíná zarovnaně vlevo pod nadpisem (bez prázdné díry vlevo)
    //    a klik na vedlejší fotku přepne aktivní snímek a další klik otevře náhled
    const firstPhoto = page.locator('figure[data-idx="0"]');
    await firstPhoto.scrollIntoViewIfNeeded();
    const firstBox = await firstPhoto.boundingBox();
    expect(firstBox).not.toBeNull();
    expect(firstBox!.x).toBeLessThan(260);

    const secondPhoto = page.locator('figure[data-idx="1"]');
    await secondPhoto.click();
    await expect(secondPhoto.locator('img')).toHaveAttribute('aria-hidden', 'false');

    const thirdPhoto = page.locator('figure[data-idx="2"]');
    await thirdPhoto.click();
    await expect(thirdPhoto.locator('img')).toHaveAttribute('aria-hidden', 'false');

    await thirdPhoto.click();
    const lightbox = page.getByRole('dialog');
    await expect(lightbox).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(lightbox).toBeHidden();

    // 3. Instagram odkaz v patičce směřuje na oficiální účet drink_boost_up
    const igLink = page.locator('footer a', { hasText: 'Instagram' });
    await expect(igLink).toHaveAttribute('href', 'https://www.instagram.com/drink_boost_up/');
  });

  test('navigation to Lovable-styled support/legal pages should work', async ({ page }) => {
    for (const supportPath of ['/obchodni-podminky', '/ochrana-osobnich-udaju', '/cookies', '/doprava-a-platba']) {
      await page.goto(supportPath, { timeout: 60000 });
      await expect(page.locator('main.boostup-v2')).toBeVisible();
      await expect(page.getByRole('link', { name: /Zpět na BoostUp/i })).toBeVisible();
      await expect(page.locator('h1').first()).toBeVisible();
    }
  });
});
