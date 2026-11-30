import { test as setup, expect } from './fixtures';
import path from 'path';

const authDir = path.join(import.meta.dirname || '', '../playwright/.auth');

setup('prepare test inventory and privileged API session', async ({ page }) => {
  const email = process.env.TEST_ADMIN_EMAIL?.trim();
  const password = process.env.TEST_ADMIN_PASSWORD?.trim();
  const crmBaseUrl = (process.env.CRM_TEST_BASE_URL || 'https://crm-test.drinkboostup.cz').replace(/\/$/, '');

  if (!email || !password) {
    console.log('Skipping CRM inventory setup: Credentials missing.');
    return;
  }

  console.log(`Setup: Logging in to CRM (${email})`);
  let supabaseOrigin = '';
  let supabaseApiKey = '';

  page.on('request', request => {
      if (request.url().includes('supabase.co')) {
          try {
              supabaseOrigin = new URL(request.url()).origin;
              const apiKey = request.headers()['apikey'];
              if (apiKey) supabaseApiKey = apiKey;
          } catch {
              // ignore malformed URLs
          }
      }
  });
  
  page.on('console', msg => {
      if (msg.type() === 'error') console.error('BROWSER ERROR (admin):', msg.text());
  });
  page.on('requestfailed', request => {
      console.error('NETWORK ERROR (admin):', request.url(), request.failure()?.errorText);
  });
  page.on('response', response => {
      if (response.status() >= 400 && response.url().includes('supabase')) {
          console.error('SUPABASE ERROR (admin): ', response.url(), response.status(), response.statusText());
      }
  });


  try {
    await page.goto(`${crmBaseUrl}/login`, { waitUntil: 'load', timeout: 60000 });
    
    const loader = page.getByTestId('admin-loader');
    if (await loader.isVisible()) {
        console.log('Setup (CRM): Waiting for auth-loading spinner to disappear...');
        await expect(loader).toBeHidden({ timeout: 30000 });
    }

    const emailInput = page.locator('#email');
    await emailInput.waitFor({ state: 'visible', timeout: 30000 });
    
    await expect(async () => {
      await emailInput.fill(email);
      await expect(emailInput).toHaveValue(email, { timeout: 1000 });
    }).toPass({ timeout: 15000 });

    const passwordInput = page.locator('#password');
    const usePassword = page.getByRole('button', { name: 'Použít heslo', exact: true });
    await expect(passwordInput.or(usePassword)).toBeVisible({ timeout: 10000 });
    if (await usePassword.isVisible()) {
      await usePassword.click();
    }
    await expect(async () => {
      await passwordInput.fill(password);
      await expect(passwordInput).toHaveValue(password, { timeout: 1000 });
    }).toPass({ timeout: 10000 });
    
    const submitBtn = page.getByTestId('login-submit-btn');
    await expect(submitBtn).toBeEnabled({ timeout: 10000 });
    await submitBtn.click();

    const errorToast = page.locator('[role="status"], [role="alert"], .sonner-toast, .toast');
    const isErrorVisible = await errorToast.isVisible({ timeout: 10000 }).catch(() => false);
    if (isErrorVisible) {
        const texts = await errorToast.allInnerTexts();
        console.error('Setup (CRM): Detected potential UI message(s):', texts.join(' | '));
    }

    try {
      await expect(page).toHaveURL(new RegExp(`^${crmBaseUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/admin(?:/|$)`), { timeout: 30000 });
    } catch (err) {
        console.error(`Setup (CRM): Redirection check failed. Current URL: ${page.url()}`);
        const bodyText = await page.innerText('body');
        if (bodyText.includes('Neplatný') || bodyText.includes('heslo') || bodyText.includes('Chyba')) {
            console.error('Setup (CRM): Found error-like text in body!');
            const visibleError = await page.locator('text=/Neplatný|heslo|Chyba/i').first().innerText().catch(() => 'N/A');
            console.error(`Setup (CRM): Specific error found: ${visibleError}`);
        }
        throw err;
    }

    // In test/preview mode (never production), keep current BoostUp flavor SKUs stocked so
    // repeated E2E checkout/payment orders do not deplete the default flavor to "Vyprodáno".
    const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || '';
    const isTestEnv =
      process.env.IS_TEST_MODE === 'true' &&
      !baseUrl.includes('://www.drinkboostup.cz') &&
      !baseUrl.includes('://drinkboostup.cz');

    if (isTestEnv) {
      expect(supabaseOrigin, 'CRM musí zpřístupnit Supabase origin pro doskladnění').not.toBe('');
      expect(supabaseApiKey, 'CRM musí zpřístupnit Supabase API key pro doskladnění').not.toBe('');
      const restocked = await page.evaluate(
        async ({ origin, apiKey }) => {
          let accessToken = '';
          for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) {
              try {
                const parsed = JSON.parse(localStorage.getItem(key) || '{}');
                accessToken = parsed?.access_token || parsed?.currentSession?.access_token || '';
                if (accessToken) break;
              } catch {
                // ignore non-JSON entries
              }
            }
          }
          if (!accessToken) return { ok: false, reason: 'missing-access-token' };

          const headers = {
            apikey: apiKey,
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          };

          const checkRes = await fetch(
            `${origin}/rest/v1/inventory?sku=in.(ginger,apple,currant,berry)&select=sku,quantity`,
            { headers }
          );
          if (!checkRes.ok) {
            return { ok: false, reason: 'inventory-read-failed', status: checkRes.status };
          }
          const rows: Array<{ sku: string; quantity: number }> = checkRes.ok ? await checkRes.json() : [];
          if (rows.length === 0) return { ok: false, reason: 'no-current-flavor-skus' };
          const lowSkus = rows.filter(r => (r.quantity ?? 0) < 250);
          if (lowSkus.length === 0) {
            return { ok: true, action: 'already-stocked', count: rows.length };
          }

          // Jediná povolená cesta: atomický SECURITY DEFINER RPC se zápisem pohybu.
          for (const row of lowSkus) {
            const delta = 500 - (row.quantity ?? 0);
            if (delta > 0) {
              const movementRes = await fetch(`${origin}/rest/v1/rpc/handle_stock_movement`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                  p_sku: row.sku,
                  p_type: 'restock',
                  p_amount: delta,
                  p_note: 'Automatické doskladnění pro CI E2E testy',
                }),
              });
              if (!movementRes.ok) {
                return { ok: false, reason: 'stock-rpc-failed', sku: row.sku, status: movementRes.status };
              }
            }
          }

          const verifyRes = await fetch(
            `${origin}/rest/v1/inventory?sku=in.(${lowSkus.map(r => r.sku).join(',')})&select=sku,quantity`,
            { headers }
          );
          const verified: Array<{ sku: string; quantity: number }> = verifyRes.ok ? await verifyRes.json() : [];
          const understocked = verified.filter(row => (row.quantity ?? 0) < 250).map(row => row.sku);
          return understocked.length === 0 && verified.length === lowSkus.length
            ? { ok: true, action: 'rpc-restocked', skus: lowSkus.map(r => r.sku) }
            : { ok: false, reason: 'stock-verification-failed', understocked };
        },
        { origin: supabaseOrigin, apiKey: supabaseApiKey }
      );
      console.log('Setup (CRM): Preview inventory top-up result:', restocked);
      expect(restocked.ok, `CRM doskladnění musí uspět: ${JSON.stringify(restocked)}`).toBe(true);
    }

    await page.context().storageState({ path: path.join(authDir, 'admin.json') });
    console.log('Setup: Saved privileged CRM state to admin.json');
  } catch (error: any) {
    console.error('CRM inventory setup FAILED:', error.message);
    console.log('DIAGNOSTIC - CURRENT URL:', page.url());
    throw error;
  }
});
