import { test as setup, expect } from './fixtures';
import path from 'path';

const authDir = path.join(import.meta.dirname || '', '../playwright/.auth');

setup('authenticate as admin', async ({ page }) => {
  const email = process.env.TEST_ADMIN_EMAIL?.trim();
  const password = process.env.TEST_ADMIN_PASSWORD?.trim();

  if (!email || !password) {
    console.log('Skipping setup for admin: Credentials missing.');
    return;
  }

  console.log(`Setup: Logging in as admin (${email})`);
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
    await page.goto('/login', { waitUntil: 'load', timeout: 60000 });
    
    const loader = page.getByTestId('admin-loader');
    if (await loader.isVisible()) {
        console.log('Setup (admin): Waiting for auth-loading spinner to disappear...');
        await expect(loader).toBeHidden({ timeout: 30000 });
    }

    const emailInput = page.locator('#email');
    await emailInput.waitFor({ state: 'visible', timeout: 30000 });
    
    await expect(async () => {
      await emailInput.fill(email);
      await expect(emailInput).toHaveValue(email, { timeout: 1000 });
    }).toPass({ timeout: 15000 });

    const passwordInput = page.locator('#password');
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
        console.error('Setup (admin): Detected potential UI message(s):', texts.join(' | '));
    }

    try {
      await expect(page).toHaveURL(/.*account|.*company-account|.*admin/, { timeout: 30000 });
    } catch (err) {
        console.error(`Setup (admin): Redirection check failed. Current URL: ${page.url()}`);
        const bodyText = await page.innerText('body');
        if (bodyText.includes('Neplatný') || bodyText.includes('heslo') || bodyText.includes('Chyba')) {
            console.error('Setup (admin): Found error-like text in body!');
            const visibleError = await page.locator('text=/Neplatný|heslo|Chyba/i').first().innerText().catch(() => 'N/A');
            console.error(`Setup (admin): Specific error found: ${visibleError}`);
        }
        throw err;
    }

    // In test/preview mode (never production), keep core bottle SKUs stocked so
    // repeated E2E checkout/payment orders do not deplete Hibiscus to "Vyprodáno".
    const baseUrl = process.env.PLAYWRIGHT_TEST_BASE_URL || '';
    const isTestEnv =
      process.env.IS_TEST_MODE === 'true' &&
      !baseUrl.includes('://www.drinkboostup.cz') &&
      !baseUrl.includes('://drinkboostup.cz');

    if (isTestEnv && supabaseOrigin && supabaseApiKey) {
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
            `${origin}/rest/v1/inventory?sku=in.(hibiscus,ginger,matcha,tropical)&select=sku,quantity`,
            { headers }
          );
          const rows: Array<{ sku: string; quantity: number }> = checkRes.ok ? await checkRes.json() : [];
          const lowSkus = rows.filter(r => (r.quantity ?? 0) < 250);
          if (lowSkus.length === 0) {
            return { ok: true, action: 'already-stocked', count: rows.length };
          }

          const patchRes = await fetch(
            `${origin}/rest/v1/inventory?sku=in.(hibiscus,ginger,matcha,tropical)&quantity=lt.250`,
            {
              method: 'PATCH',
              headers: { ...headers, Prefer: 'return=representation' },
              body: JSON.stringify({ quantity: 500 }),
            }
          );
          const patched = patchRes.ok ? await patchRes.json().catch(() => []) : [];
          if (patchRes.ok && Array.isArray(patched) && patched.length >= lowSkus.length) {
            return { ok: true, action: 'patched', updated: patched.length };
          }

          // Fallback via SECURITY DEFINER RPC handle_stock_movement
          for (const row of lowSkus) {
            const delta = 500 - (row.quantity ?? 0);
            if (delta > 0) {
              await fetch(`${origin}/rest/v1/rpc/handle_stock_movement`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                  p_sku: row.sku,
                  p_type: 'restock',
                  p_amount: delta,
                  p_note: 'Automatické doskladnění pro CI E2E testy',
                }),
              });
            }
          }
          return { ok: true, action: 'rpc-restocked', skus: lowSkus.map(r => r.sku) };
        },
        { origin: supabaseOrigin, apiKey: supabaseApiKey }
      );
      console.log('Setup (admin): Preview inventory top-up result:', restocked);
    }

    await page.context().storageState({ path: path.join(authDir, 'admin.json') });
    console.log('Setup: Saved state for admin to admin.json');
  } catch (error: any) {
    console.error('Setup FAILED for admin:', error.message);
    console.log('DIAGNOSTIC - CURRENT URL:', page.url());
    throw error;
  }
});
