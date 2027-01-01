import { test, expect } from './fixtures';
import type { Page } from '@playwright/test';

const fillRequired = async (page: Page) => {
  await page.getByLabel('Jméno a příjmení').fill('Karel Testovací');
  await page.getByLabel('Číslo objednávky').fill('ORDER-999');
  await page.getByLabel('E-mail pro potvrzení').fill('karel@testovaci.cz');
  await page.getByRole('button', { name: 'Pokračovat' }).click();
};

test.describe('Odstoupení od smlouvy', () => {
  test('z patičky webu vede jednoznačné tlačítko', async ({ page }) => {
    await page.goto('/');
    const button = page.locator('footer').getByRole('link', { name: 'Odstoupit od smlouvy' }).last();
    await button.scrollIntoViewIfNeeded();
    await button.click();
    await expect(page).toHaveURL(/\/odstoupeni-od-smlouvy$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Odstoupit od smlouvy' })).toBeVisible();
  });

  test('předvyplní údaje z odkazu v CRM', async ({ page }) => {
    await page.goto('/odstoupeni-od-smlouvy?orderId=TEST-123&email=test@example.com&name=Jan%20Novák&date=24.12.2025');
    await expect(page.getByLabel('Jméno a příjmení')).toHaveValue('Jan Novák');
    await expect(page.getByLabel('E-mail pro potvrzení')).toHaveValue('test@example.com');
    await expect(page.getByLabel('Číslo objednávky')).toHaveValue('TEST-123');
  });

  test('odešle odstoupení až po potvrzení, stačí tři povinné údaje', async ({ page }) => {
    const requests: Record<string, unknown>[] = [];
    await page.route('**/api/send-email', async (route) => {
      requests.push(route.request().postDataJSON());
      await route.fulfill({ json: { success: true, confirmationSent: true, submittedAt: '2027-01-02T09:30:15.000Z' } });
    });
    const subscriptionActions: string[] = [];
    await page.route('**/api/subscription-cancel-public', async (route) => {
      subscriptionActions.push(route.request().postDataJSON().action);
      await route.fulfill({ json: { found: true, isSubscriptionOrder: false, hasActiveSubscription: true } });
    });

    await page.goto('/odstoupeni-od-smlouvy');
    await fillRequired(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Zkontrolujte údaje' })).toBeVisible();
    expect(requests).toHaveLength(0);

    await page.getByRole('button', { name: 'Potvrdit odstoupení od smlouvy' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Odstoupení jsme přijali' })).toBeVisible();
    await expect(page.getByText('10:30:15')).toBeVisible();
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      type: 'withdrawal_request',
      customerName: 'Karel Testovací',
      orderId: 'ORDER-999',
      customerEmail: 'karel@testovaci.cz',
    });
    // Běžná objednávka nesmí zrušit předplatné stejného zákazníka
    await expect.poll(() => subscriptionActions).toEqual(['lookup']);
  });

  test('část objednávky s poznámkou a předvyplněné číslo z odkazu', async ({ page }) => {
    let sent: Record<string, unknown> = {};
    await page.route('**/api/send-email', async (route) => {
      sent = route.request().postDataJSON();
      await route.fulfill({ json: { success: true, confirmationSent: true, submittedAt: '2027-01-02T09:30:15.000Z' } });
    });
    await page.route('**/api/subscription-cancel-public', (route) => route.fulfill({ status: 404, json: {} }));
    await page.goto('/odstoupeni-od-smlouvy?orderId=BUP42');
    await expect(page.getByLabel('Číslo objednávky')).toHaveValue('BUP42');
    await expect(page.getByLabel('Celá objednávka')).toBeChecked();
    await expect(page.getByLabel('Které zboží vracíte?')).toHaveCount(0);
    await page.getByLabel('Část objednávky').check();
    await page.getByLabel('Které zboží vracíte?').fill('2 lahvičky');
    await page.getByLabel('Jméno a příjmení').fill('Karel Testovací');
    await page.getByLabel('E-mail pro potvrzení').fill('karel@testovaci.cz');
    await page.getByRole('button', { name: 'Pokračovat' }).click();
    await expect(page.getByText('2 lahvičky').first()).toBeVisible();
    await page.getByRole('button', { name: 'Potvrdit odstoupení od smlouvy' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Odstoupení jsme přijali' })).toBeVisible();
    expect(sent).toMatchObject({ orderId: 'BUP42', isPartial: true, partialNote: '2 lahvičky', leaveBlank: '' });
  });

  test('při selhání API zůstanou údaje a jde to zkusit znovu', async ({ page }) => {
    await page.route('**/api/send-email', (route) => route.fulfill({ status: 500, json: { error: 'Server error' } }));
    await page.goto('/odstoupeni-od-smlouvy');
    await fillRequired(page);
    await page.getByRole('button', { name: 'Potvrdit odstoupení od smlouvy' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'nepodařilo odeslat' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Potvrdit odstoupení od smlouvy' })).toBeEnabled();
    await expect(page.getByText('ORDER-999').first()).toBeVisible();
  });
});
