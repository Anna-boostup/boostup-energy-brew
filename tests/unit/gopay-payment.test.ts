import { afterEach, expect, it, vi } from 'vitest';
import handler from '../../api/create-gopay-payment';
import { calculateSecureOrderTotal } from '../../api/_lib/secure-calculator.js';

vi.mock('../../api/_lib/secure-calculator.js', () => ({ calculateSecureOrderTotal: vi.fn() }));
vi.mock('../../api/_rate-limit.js', () => ({ checkRateLimit: async () => ({ success: true }) }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

const createRequest = () => new Request('https://drinkboostup.cz/api/create-gopay-payment', {
  method: 'POST',
  body: JSON.stringify({ orderNumber: 'ORDER-1', customerEmail: 'request@example.test', total: 1 }),
});

function mockOrder(paymentMethod: string, email: string) {
  vi.mocked(calculateSecureOrderTotal).mockResolvedValue({
    cartTotal: 229,
    shippingCost: 79,
    finalTotal: 308,
    secureItems: [{ name: 'BoostUp', price: 229, quantity: 1 }],
    currency: 'czk',
    currencyCode: 'CZK',
    country: 'CZ',
    order: { customer_email: email, delivery_info: { paymentMethod } },
  });
}

it.each([
  ['apple_pay', 'APPLE_PAY'],
  ['google_pay', 'GPAY'],
  ['card', 'PAYMENT_CARD'],
])('passes the saved order email and preselects %s at GoPay', async (method, instrument) => {
  vi.stubEnv('IS_TEST_MODE', 'false');
  mockOrder(method, ' saved@example.test ');
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ access_token: 'test-token' }))
    .mockResolvedValueOnce(Response.json({ id: 42, gw_url: 'https://checkout.gopay.com/' }));
  vi.stubGlobal('fetch', fetch);

  expect((await handler(createRequest())).status).toBe(200);
  const payload = JSON.parse(fetch.mock.calls[1][1].body);
  expect(payload).toMatchObject({
    amount: 30800,
    payer: { contact: { email: 'saved@example.test' }, default_payment_instrument: instrument },
  });
  expect(payload.payer.allowed_payment_instruments).toEqual(['PAYMENT_CARD', 'BANK_ACCOUNT', 'APPLE_PAY', 'GPAY']);
});

it('rejects an order without a saved email before calling GoPay', async () => {
  vi.stubEnv('IS_TEST_MODE', 'false');
  mockOrder('apple_pay', ' ');
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);

  expect((await handler(createRequest())).status).toBe(400);
  expect(fetch).not.toHaveBeenCalled();
});
