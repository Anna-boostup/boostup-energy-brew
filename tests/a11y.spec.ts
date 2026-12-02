import { test, expect } from './fixtures';
import AxeBuilder from '@axe-core/playwright';

/**
 * Accessibility (A11y) Tests
 * Kontroluje, zda jsou na webu splněny základní předpoklady přístupnosti (dostatečný kontrast textů, správné nadpisy, aria atributy).
 */

const pathsToTest = [
  '/',
  '/login',
  '/checkout',
  '/payment/success?orderNumber=BUP123456&amount=849&status=pending',
  '/payment/error',
];

test.describe('Accessibility Tests', () => {
  for (const path of pathsToTest) {
    test(`Accessibility validation on ${path}`, async ({ page }) => {
      await page.goto(path, { waitUntil: 'load', timeout: 45000 });
      await expect(page.locator('h1').first()).toBeVisible({ timeout: 20000 });
      // Počkat na dotažení vstupní fade-in animace (např. Framer Motion na /payment/success), aby axe neměřil poloprůhledný stav
      await expect.poll(async () => {
        return page.evaluate(() => {
          let el: HTMLElement | null = document.querySelector('h1');
          while (el) {
            if (parseFloat(getComputedStyle(el).opacity) < 0.99) return false;
            el = el.parentElement;
          }
          return true;
        });
      }, { timeout: 5000 }).toBe(true);

      // WCAG 2.0 & 2.1 Level A / AA (kontrast, popisky formulářů, alt texty fotek, ARIA atributy)
      // Výjimka pro záměrný brandový nápis „V MALÝM.“ v limetkovém odstínu #C8CB4F v hero nadpisu
      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .exclude('.cc-window')
        .exclude('[data-hero-in] .font-\\[Mansalva\\]')
        .analyze();

      // Pokud axe-core najde nějaká porušení, test spadne a do logu se vypíše pole chyb
      if (accessibilityScanResults.violations.length > 0) {
        console.error(`A11y violations on ${path}:`, JSON.stringify(accessibilityScanResults.violations, null, 2));
      }

      expect(accessibilityScanResults.violations.length).toBe(0);
    });
  }
});
