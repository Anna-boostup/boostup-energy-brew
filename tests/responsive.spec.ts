import { test, expect } from './fixtures';

/**
 * Komplexní responzivní testy veřejného e-shopu napříč rozlišeními telefonů,
 * tabletů, notebooků a velkých monitorů.
 *
 * Kontroluje:
 *  - nulové vodorovné přetékání dokumentu i jednotlivých prvků na stránce,
 *  - nerozbitou horní navigaci [data-site-header] (žádné překryvy ani zalomení na 2 řádky),
 *  - mobilní menu a viditelnost CTA tlačítka i na nejmenším telefonu (320×568),
 *  - interaktivní prvky (Mix příchutí, Složení modal, patička s newsletterem),
 *  - stránku /login (nezakrytý odkaz „Zpět na web“) a /checkout na mobilních displejích.
 */

const VIEWPORTS = [
  // Telefony
  { name: 'phone-320-se', width: 320, height: 568 },
  { name: 'phone-360-android', width: 360, height: 800 },
  { name: 'phone-375-iphone-mini', width: 375, height: 667 },
  { name: 'phone-390-iphone', width: 390, height: 844 },
  { name: 'phone-412-pixel', width: 412, height: 915 },
  { name: 'phone-430-pro-max', width: 430, height: 932 },
  // Tablety
  { name: 'tablet-768-ipad-portrait', width: 768, height: 1024 },
  { name: 'tablet-820-ipad-air', width: 820, height: 1180 },
  { name: 'tablet-1024-ipad-landscape', width: 1024, height: 768 },
  // Notebooky & monitory
  { name: 'laptop-1280', width: 1280, height: 800 },
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'desktop-1920', width: 1920, height: 1080 },
] as const;

const CHECKOUT_VIEWPORTS = [
  { name: 'phone-320-se', width: 320, height: 568 },
  { name: 'phone-360-android', width: 360, height: 800 },
  { name: 'phone-390-iphone', width: 390, height: 844 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1280', width: 1280, height: 800 },
] as const;

test.describe('Responzivní design — všechny velikosti obrazovek', () => {
  test('Homepage (/) bez přetékání a překryvů na 12 rozlišeních (320px–1920px)', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load', timeout: 60000 });

    for (const vp of VIEWPORTS) {
      await test.step(`Viewport ${vp.name} (${vp.width}×${vp.height})`, async () => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.waitForTimeout(150);

        const metrics = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          const docOverflow = document.documentElement.scrollWidth - vw;

          const header = document.querySelector('[data-site-header]');
          const headerRect = header?.getBoundingClientRect();

          // Kontrola všech viditelných interaktivních prvků v horní liště
          const headerControls = Array.from(
            document.querySelectorAll('[data-site-header] a, [data-site-header] button')
          )
            .filter((el) => {
              const cs = getComputedStyle(el);
              const r = el.getBoundingClientRect();
              return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
            })
            .map((el) => {
              const r = el.getBoundingClientRect();
              return {
                label: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30),
                left: Math.round(r.left),
                right: Math.round(r.right),
              };
            });

          // Kontrola patičky a formuláře newsletteru
          const footerForm = document.querySelector('footer form');
          const footerFormRect = footerForm?.getBoundingClientRect();

          return {
            vw,
            docOverflow,
            headerHeight: headerRect ? Math.round(headerRect.height) : 0,
            headerControls,
            footerOverflow: footerFormRect ? Math.round(footerFormRect.right - vw) : 0,
          };
        });

        const maxAllowedHeaderHeight = vp.width < 480 ? 168 : vp.width < 1280 ? 132 : 104;
        expect(metrics.docOverflow, `[${vp.name}] Stránka má vodorovný posuvník (+${metrics.docOverflow}px)`).toBeLessThanOrEqual(1);
        expect(metrics.headerHeight, `[${vp.name}] Horní lišta přesáhla maximální výšku (${metrics.headerHeight}px > ${maxAllowedHeaderHeight}px)`).toBeLessThanOrEqual(maxAllowedHeaderHeight);
        expect(metrics.footerOverflow, `[${vp.name}] Newsletter formulář v patičce přetéká vpravo (+${metrics.footerOverflow}px)`).toBeLessThanOrEqual(1);

        for (const ctrl of metrics.headerControls) {
          expect(ctrl.left, `[${vp.name}] Prvek "${ctrl.label}" vyčnívá vlevo`).toBeGreaterThanOrEqual(0);
          expect(ctrl.right, `[${vp.name}] Prvek "${ctrl.label}" přetéká vpravo (${ctrl.right} > ${metrics.vw})`).toBeLessThanOrEqual(metrics.vw + 1);
        }

        // The visible account link must own its hit area, not just be inside the viewport.
        const account = page.getByTestId('header-account-btn').filter({ visible: true });
        await expect(account).toBeVisible();
        const accountOwnsHitArea = await account.evaluate((el) => {
          const r = el.getBoundingClientRect();
          return [0.25, 0.5, 0.75].every((fraction) => {
            const target = document.elementFromPoint(r.left + r.width * fraction, r.top + r.height / 2);
            return target === el || (target !== null && el.contains(target));
          });
        });
        expect(accountOwnsHitArea, `[${vp.name}] Ikona účtu nesmí být překrytá jiným prvkem`).toBe(true);
        await page.mouse.move(1, vp.height - 1);
        const restingBackground = await account.evaluate(el => getComputedStyle(el).backgroundColor);
        await account.hover();
        await expect(account).toHaveCSS('cursor', 'pointer');
        await expect.poll(() => account.evaluate(el => getComputedStyle(el).backgroundColor), {
          message: `[${vp.name}] Ikona účtu musí mít viditelný hover`,
        }).not.toBe(restingBackground);
        await account.click({ trial: true });

        if (vp.width >= 1024) {
          const gap = await page.locator('[data-nav-actions]').evaluate((actions) => {
            const links = document.querySelector('[data-nav-links]');
            return links ? actions.getBoundingClientRect().left - links.getBoundingClientRect().right : -1;
          });
          const minGap = vp.width >= 1280 ? 64 : 48;
          expect(gap, `[${vp.name}] Mezi navigací a ikonami musí být alespoň ${minGap} px`).toBeGreaterThanOrEqual(minGap - 0.5);
          const linksGap = await page.locator('[data-nav-actions]').evaluate((actions) => {
            const links = document.querySelector('[data-nav-links] ul');
            return links ? actions.getBoundingClientRect().left - links.getBoundingClientRect().right : -1;
          });
          expect(linksGap, `[${vp.name}] Odkazy nesmí přetékat do ikon`).toBeGreaterThanOrEqual(minGap - 0.5);
        }

        // Navigace: buď je k dispozici hamburger menu, nebo jsou všechny kotevní odkazy přímo viditelné v liště
        const menuBtn = page.locator('button[aria-label="Otevřít menu"]');
        if ((await menuBtn.count()) > 0 && vp.width < 1024) {
          await expect(menuBtn, `[${vp.name}] Hamburger menu musí být viditelné`).toBeVisible();
        } else {
          await expect(
            page.locator('[data-site-header] a[href="#prichute"]'),
            `[${vp.name}] Odkaz Příchutě musí být přímo viditelný v liště`
          ).toBeVisible();
        }
      });
    }
  });

  test('Ikona účtu skutečně otevře přihlášení na desktopu i mobilu', async ({ page }) => {
    for (const width of [390, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/', { waitUntil: 'load', timeout: 60000 });
      const account = page.getByTestId('header-account-btn').filter({ visible: true });
      await expect(account).toHaveAttribute('href', '/login');
      await account.click();
      await expect(page).toHaveURL(/\/login(?:[?#].*)?$/);
    }
  });

  test('Mobilní navigace, Mix příchutí a Složení modal na nejmenších telefonech (320px & 360px)', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.goto('/', { waitUntil: 'load', timeout: 60000 });

    // 1. Pokud existuje hamburger menu, otestovat jeho otevření; jinak ověřit přímo viditelné odkazy a nepřekrývání H1
    const menuBtn = page.locator('button[aria-label="Otevřít menu"]');
    if ((await menuBtn.count()) > 0 && (await menuBtn.isVisible())) {
      await menuBtn.click();
      const drawerCta = page.locator('[role="dialog"] a', { hasText: /Koupit BoostUp/i });
      await expect(drawerCta).toBeVisible();
      const ctaBox = await drawerCta.boundingBox();
      expect(ctaBox?.height ?? 0, 'CTA v mobilním menu nesmí být svisle zmáčknuté na 320×568').toBeGreaterThanOrEqual(40);
      await page.locator('button[aria-label="Zavřít menu"]').click();
    } else {
      const navLinks = page.locator('[data-site-header] ul a');
      expect(await navLinks.count()).toBeGreaterThanOrEqual(6);
      const headerBox = await page.locator('[data-site-header]').boundingBox();
      const h1Box = await page.locator('h1').first().boundingBox();
      expect(
        (h1Box?.y ?? 0) >= (headerBox ? headerBox.y + headerBox.height - 4 : 0),
        'Fixní dvouřádková navigace na 320px nesmí překrývat hlavní nadpis H1'
      ).toBe(true);
    }

    // 2. Zapnout Mix příchutí a otevřít Složení modal
    const mixBtn = page.getByRole('button', { name: /Mix příchutí/i });
    await mixBtn.scrollIntoViewIfNeeded();
    await mixBtn.click();
    const overflowAfterMix = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth
    );
    expect(overflowAfterMix).toBeLessThanOrEqual(1);

    const labelBtn = page.getByRole('button', { name: /Složení a nutriční hodnoty/i });
    await labelBtn.click();
    const dialog = page.locator('[role="dialog"]').first();
    await expect(dialog).toBeVisible();
    const dlgBox = await dialog.boundingBox();
    expect(dlgBox?.width ?? 999).toBeLessThanOrEqual(321);
  });

  test('Pokladna (/checkout) a Přihlášení (/login) bez přetékání na telefonech a tabletech', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load', timeout: 60000 });
    await page.evaluate(() => {
      localStorage.setItem(
        'boostup_cart',
        JSON.stringify([
          {
            id: 'ginger-12',
            name: 'BoostUp 12x Pack (Ginger Twist)',
            price: 849,
            quantity: 1,
            flavor: 'ginger',
            pack: 12,
            flavorMode: 'single',
            image: '/boostup/bottle-ginger-v2.webp',
          },
        ])
      );
    });

    // 1. Kontrola /login (odkaz Zpět na web nesmí být překrytý kartou)
    for (const vp of CHECKOUT_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto('/login', { waitUntil: 'load', timeout: 30000 });
      const backLink = page.getByRole('link', { name: /Zpět na web/i });
      await expect(backLink, `[login ${vp.name}] Odkaz Zpět na web musí být vidět`).toBeVisible();
      const clickable = await backLink.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !!hit && (el === hit || el.contains(hit));
      });
      expect(clickable, `[login ${vp.name}] Odkaz Zpět na web je překrytý jiným prvkem`).toBe(true);
    }

    // 2. Kontrola /checkout (karty formuláře ani tlačítko odeslání nesmí přetékat vpravo)
    await page.goto('/checkout', { waitUntil: 'load', timeout: 30000 });
    await expect(page.locator('h1')).toBeVisible({ timeout: 20000 });

    for (const vp of CHECKOUT_VIEWPORTS) {
      await test.step(`Checkout ${vp.name} (${vp.width}×${vp.height})`, async () => {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.waitForTimeout(150);

        const check = await page.evaluate(() => {
          const vw = document.documentElement.clientWidth;
          const docOverflow = document.documentElement.scrollWidth - vw;
          const offenders: string[] = [];
          for (const el of Array.from(document.querySelectorAll('main form > div, main input, [data-testid="checkout-submit-btn"]'))) {
            const r = el.getBoundingClientRect();
            if (r.width > 0 && r.right > vw + 1.5) {
              offenders.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} right=${Math.round(r.right)} > ${vw}`);
            }
          }
          return { docOverflow, offenders };
        });

        expect(check.docOverflow, `[checkout ${vp.name}] Vodorovný posuvník (+${check.docOverflow}px)`).toBeLessThanOrEqual(1);
        expect(check.offenders, `[checkout ${vp.name}] Přetékající prvky: ${check.offenders.join(', ')}`).toEqual([]);
      });
    }

    // 3. Kontrola /payment/success (včetně QR pokynů) a /payment/error na telefonech a tabletech
    for (const targetPath of [
      '/payment/success?orderNumber=BUP123456&amount=849&status=pending',
      '/payment/error?message=Testovac%C3%AD%20chyba%20platby',
    ]) {
      await page.goto(targetPath, { waitUntil: 'load', timeout: 30000 });
      await expect(page.locator('h1')).toBeVisible({ timeout: 20000 });
      for (const vp of CHECKOUT_VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.waitForTimeout(100);
        const docOverflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(docOverflow, `[${targetPath} ${vp.name}] Vodorovný posuvník (+${docOverflow}px)`).toBeLessThanOrEqual(1);
      }
    }
  });
});
