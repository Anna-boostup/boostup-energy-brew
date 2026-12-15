// @vitest-environment node

import { afterEach, expect, it, vi } from 'vitest';

const mockSdkInstance = {
  authenticate: vi.fn(),
  createPayment: vi.fn(),
  getBrowserKeys: vi.fn(),
  verifyWebhook: vi.fn(),
  getPaymentStatus: vi.fn(),
};

vi.mock('@gopaycz/gopay-js-sdk', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@gopaycz/gopay-js-sdk')>();
  return {
    ...actual,
    createGoPaySDK: vi.fn(() => mockSdkInstance),
  };
});

const supabaseMockState = {
  orderStatus: 'pending',
  updatedPayload: null as Record<string, unknown> | null,
  updates: [] as Array<{ payload: Record<string, unknown>; filters: Array<[string, unknown]> }>,
};

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    from: vi.fn((table: string) => {
      if (table === 'orders') {
        return {
          select: vi.fn(() => {
            const row = async () => ({
              data: {
                id: 'ORDER-1',
                status: supabaseMockState.orderStatus,
                customer_email: 'saved@example.test',
                total: 308,
                delivery_info: { deliveryMethod: 'courier' },
              },
              error: null,
            });
            return { eq: vi.fn(() => ({ single: vi.fn(row), maybeSingle: vi.fn(row) })) };
          }),
          update: vi.fn((payload: Record<string, unknown>) => {
            supabaseMockState.updatedPayload = payload;
            const filters: Array<[string, unknown]> = [];
            supabaseMockState.updates.push({ payload, filters });
            // Řetězitelné .eq(...).eq(...), které jde zároveň awaitovat
            const chain: any = {
              eq: vi.fn((column: string, value: unknown) => {
                filters.push([column, value]);
                return chain;
              }),
              then: (resolve: (v: { error: null }) => unknown) => Promise.resolve({ error: null }).then(resolve),
            };
            return chain;
          }),
        };
      }
      return {
        insert: vi.fn(async () => ({ error: null })),
      };
    }),
  })),
}));

vi.mock('../../api/_lib/secure-calculator.js', () => ({ calculateSecureOrderTotal: vi.fn() }));
vi.mock('../../api/_rate-limit.js', () => ({ checkRateLimit: async () => ({ success: true }) }));
vi.mock('../../api/_packeta-helper.js', () => ({ createPacketaPacket: vi.fn() }));

import handler from '../../api/create-gopay-payment';
import webhookHandler from '../../api/gopay-webhook';
import { calculateSecureOrderTotal } from '../../api/_lib/secure-calculator.js';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  supabaseMockState.orderStatus = 'pending';
  supabaseMockState.updatedPayload = null;
  supabaseMockState.updates = [];
});

const createRequest = (extra: Record<string, unknown> = {}) =>
  new Request('https://drinkboostup.cz/api/create-gopay-payment', {
    method: 'POST',
    headers: { origin: 'https://test.drinkboostup.cz' },
    body: JSON.stringify({
      orderNumber: 'ORDER-1',
      customerEmail: 'request@example.test',
      total: 1,
      ...extra,
    }),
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
    order: {
      customer_email: email,
      delivery_info: {
        paymentMethod,
        firstName: 'Jan',
        lastName: 'Novák',
        phone: '+420777111222',
        street: 'Zemědělská',
        houseNumber: '1',
        city: 'Brno',
        zip: '61300',
        country: 'CZ',
      },
    },
  });
}

it.each([
  ['apple_pay', 'APPLE_PAY'],
  ['google_pay', 'GPAY'],
  ['card', 'PAYMENT_CARD'],
])(
  'falls back to GoPay v3 when GOPAY_SHAREABLE_KEY is unset and preselects %s',
  async (method, instrument) => {
    vi.stubEnv('IS_TEST_MODE', 'false');
    vi.stubEnv('GOPAY_SHAREABLE_KEY', '');
    mockOrder(method, ' saved@example.test ');
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ access_token: 'test-token' }))
      .mockResolvedValueOnce(Response.json({ id: 42, gw_url: 'https://checkout.gopay.com/' }));
    vi.stubGlobal('fetch', fetch);

    const res = await handler(createRequest());
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.mode).toBe('v3');
    const payload = JSON.parse(fetch.mock.calls[1][1].body);
    expect(payload).toMatchObject({
      amount: 30800,
      payer: { contact: { email: 'saved@example.test' }, default_payment_instrument: instrument },
    });
    expect(payload.payer.allowed_payment_instruments).toEqual([
      'PAYMENT_CARD',
      'BANK_ACCOUNT',
      'APPLE_PAY',
      'GPAY',
    ]);
    // ID platby ukládá server (zákazník objednávku upravit nesmí)
    expect(supabaseMockState.updates).toEqual([
      {
        payload: { delivery_info: { deliveryMethod: 'courier', gopayPaymentId: '42' } },
        filters: [['id', 'ORDER-1'], ['status', 'pending']],
      },
    ]);
  }
);

it('does not store the GoPay payment ID on an order that is no longer pending', async () => {
  vi.stubEnv('IS_TEST_MODE', 'false');
  vi.stubEnv('GOPAY_SHAREABLE_KEY', '');
  supabaseMockState.orderStatus = 'cancelled';
  mockOrder('card', 'saved@example.test');
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(Response.json({ access_token: 'test-token' }))
      .mockResolvedValueOnce(Response.json({ id: 43, gw_url: 'https://checkout.gopay.com/' }))
  );

  const res = await handler(createRequest());
  expect(res.status).toBe(200);
  expect(supabaseMockState.updates).toEqual([]);
});

it('creates a GoPay API v4 wallet session only after explicitly opting in', async () => {
  vi.stubEnv('IS_TEST_MODE', 'false');
  vi.stubEnv('GOPAY_GO_ID', '8765432100');
  vi.stubEnv('GOPAY_CLIENT_ID', '1234567890');
  vi.stubEnv('GOPAY_CLIENT_SECRET', 'secret-xyz');
  vi.stubEnv('GOPAY_SHAREABLE_KEY', 'sb_test_shareable_key');
  vi.stubEnv('GOPAY_V4_ENABLED', 'true');
  vi.stubEnv('GOPAY_V4_ENV', 'sandbox');
  mockOrder('google_pay', ' saved@example.test ');

  mockSdkInstance.authenticate.mockResolvedValueOnce(undefined);
  mockSdkInstance.createPayment.mockResolvedValueOnce({
    id: '300000999',
    order_number: 'ORDER-1',
    state: 'CREATED',
    amount: 30800,
    currency: 'CZK',
    customer: { email: 'saved@example.test' },
    gw_url: 'https://gw.sandbox.gopay.com/gw/300000999',
    payment_secret: 'ps_secret_token_999',
  });
  mockSdkInstance.getBrowserKeys.mockReturnValueOnce({
    shareable_key: 'sb_test_shareable_key',
    client_id: '1234567890',
  });

  const res = await handler(createRequest());
  expect(res.status).toBe(200);
  expect(res.headers.get('cache-control')).toBe('no-store');

  const json = await res.json();
  expect(supabaseMockState.updates.map((u) => u.payload)).toEqual([
    { delivery_info: { deliveryMethod: 'courier', gopayPaymentId: '300000999' } },
  ]);
  expect(json).toEqual({
    mode: 'v4',
    id: '300000999',
    paymentId: '300000999',
    paymentSecret: 'ps_secret_token_999',
    shareableKey: 'sb_test_shareable_key',
    clientId: '1234567890',
    environment: 'sandbox',
    gw_url: 'https://gw.sandbox.gopay.com/gw/300000999',
  });

  expect(mockSdkInstance.createPayment).toHaveBeenCalledWith(
    '8765432100',
    expect.objectContaining({
      amount: 30800,
      currency: 'CZK',
      order_number: 'ORDER-1',
      customer: expect.objectContaining({
        email: 'saved@example.test',
        first_name: 'Jan',
        last_name: 'Novák',
        street: 'Zemědělská 1',
        city: 'Brno',
        postal_code: '61300',
        country_code: 'CZE',
      }),
    })
  );
});

it.each([
  ['google_pay', undefined],
  ['apple_pay', 'false'],
  ['card', 'true'],
])('keeps %s on v3 with v4 flag %s even when credentials exist', async (method, enabled) => {
  vi.stubEnv('IS_TEST_MODE', 'false');
  vi.stubEnv('GOPAY_V4_ENABLED', enabled);
  vi.stubEnv('GOPAY_SHAREABLE_KEY', 'sb_test_shareable_key');
  vi.stubEnv('GOPAY_V4_ENV', 'sandbox');
  vi.stubEnv('GOPAY_GO_ID', '8765432100');
  vi.stubEnv('GOPAY_CLIENT_ID', '1234567890');
  vi.stubEnv('GOPAY_CLIENT_SECRET', 'test-secret');
  mockOrder(method, 'saved@example.test');
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce(Response.json({ access_token: 'test-token' }))
    .mockResolvedValueOnce(Response.json({ id: 42, gw_url: 'https://checkout.gopay.com/' })));

  const res = await handler(createRequest());
  expect(res.status).toBe(200);
  await expect(res.json()).resolves.toMatchObject({ mode: 'v3' });
  expect(mockSdkInstance.createPayment).not.toHaveBeenCalled();
});

it('rejects an order without a saved email before calling GoPay', async () => {
  vi.stubEnv('IS_TEST_MODE', 'false');
  mockOrder('apple_pay', ' ');
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);

  expect((await handler(createRequest())).status).toBe(400);
  expect(fetch).not.toHaveBeenCalled();
  expect(mockSdkInstance.createPayment).not.toHaveBeenCalled();
});

it('verifies GoPay API v4 signed webhook and marks pending order as paid', async () => {
  vi.stubEnv('GOPAY_CLIENT_ID', '1234567890');
  vi.stubEnv('GOPAY_CLIENT_SECRET', 'secret-xyz');
  vi.stubEnv('GOPAY_V4_ENV', 'sandbox');

  mockSdkInstance.authenticate.mockResolvedValueOnce(undefined);
  mockSdkInstance.verifyWebhook.mockResolvedValueOnce({
    id: 'evt_123',
    type: 'payments.paid',
    occurred_at: '2026-12-01T12:00:00Z',
    data: { payment_id: '300000999' },
  });
  mockSdkInstance.getPaymentStatus.mockResolvedValueOnce({
    id: '300000999',
    order_number: 'ORDER-1',
    state: 'PAID',
    amount: 30800,
    currency: 'CZK',
    customer: { email: 'saved@example.test' },
    gw_url: 'https://gw.sandbox.gopay.com/gw/300000999',
    payment_secret: 'ps_secret_token_999',
  });

  const webhookReq = new Request('https://drinkboostup.cz/api/gopay-webhook', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-gopay-signature': 't=1700000000,v1=valid_sig',
    },
    body: JSON.stringify({
      id: 'evt_123',
      type: 'payments.paid',
      occurred_at: '2026-12-01T12:00:00Z',
      data: { payment_id: '300000999' },
    }),
  });

  const res = await webhookHandler(webhookReq);
  expect(res.status).toBe(200);
  expect(supabaseMockState.updatedPayload).toEqual({
    status: 'paid',
    delivery_info: { deliveryMethod: 'courier', gopayPaymentId: '300000999' },
  });
});

it('rejects GoPay API v4 POST webhook when X-GoPay-Signature header is missing', async () => {
  vi.stubEnv('GOPAY_CLIENT_ID', '1234567890');
  vi.stubEnv('GOPAY_CLIENT_SECRET', 'secret-xyz');

  const webhookReq = new Request('https://drinkboostup.cz/api/gopay-webhook', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: 'evt_spoof', type: 'payments.paid', data: { payment_id: '1' } }),
  });

  const res = await webhookHandler(webhookReq);
  expect(res.status).toBe(400);
  expect(supabaseMockState.updatedPayload).toBeNull();
});

const v3NotificationRequest = (id: string) =>
  new Request(`https://drinkboostup.cz/api/gopay-webhook?id=${id}`, { method: 'GET' });

function stubV3GoPay(statusResponse: Response) {
  vi.stubEnv('GOPAY_CLIENT_ID', '1234567890');
  vi.stubEnv('GOPAY_CLIENT_SECRET', 'secret-xyz');
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      String(url).endsWith('/oauth2/token')
        ? new Response(JSON.stringify({ access_token: 'token' }), { status: 200 })
        : statusResponse
    )
  );
}

it('marks the order paid from a GoPay v3 notification', async () => {
  stubV3GoPay(new Response(JSON.stringify({
    id: 3001, order_number: 'ORDER-1', state: 'PAID', amount: 30800, currency: 'CZK',
  }), { status: 200 }));

  const res = await webhookHandler(v3NotificationRequest('3001'));
  expect(res.status).toBe(200);
  expect(supabaseMockState.updatedPayload).toEqual({
    status: 'paid',
    delivery_info: { deliveryMethod: 'courier', gopayPaymentId: '3001' },
  });
});

it('returns 500 so GoPay retries when the v3 payment status is unavailable', async () => {
  stubV3GoPay(new Response('upstream error', { status: 502 }));

  const res = await webhookHandler(v3NotificationRequest('3001'));
  expect(res.status).toBe(500);
  expect(supabaseMockState.updatedPayload).toBeNull();
});

it('does not mark the order paid when GoPay returns a different v3 payment ID', async () => {
  stubV3GoPay(new Response(JSON.stringify({
    id: 9999, order_number: 'ORDER-1', state: 'PAID', amount: 30800, currency: 'CZK',
  }), { status: 200 }));

  const res = await webhookHandler(v3NotificationRequest('3001'));
  expect(res.status).toBe(500);
  expect(supabaseMockState.updatedPayload).toBeNull();
});
