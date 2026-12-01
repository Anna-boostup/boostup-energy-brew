import {
    combineScopes,
    createGoPaySDK,
    GoPayErrorCodes,
    GoPayHTTPError,
    GoPayScopes,
    GoPaySDKError,
    isKnownEvent,
    type GoPayEnvironment,
} from '@gopaycz/gopay-js-sdk';

export { GoPayErrorCodes, GoPayHTTPError, GoPaySDKError };

const SUPPORTED_V4_CURRENCIES = ['CZK', 'EUR', 'PLN', 'USD', 'GBP', 'HUF', 'RON'] as const;
export type GoPayV4Currency = (typeof SUPPORTED_V4_CURRENCIES)[number];

const ISO2_TO_ISO3: Record<string, string> = {
    CZ: 'CZE',
    SK: 'SVK',
    PL: 'POL',
    DE: 'DEU',
    AT: 'AUT',
    HU: 'HUN',
    RO: 'ROU',
    GB: 'GBR',
    UK: 'GBR',
    US: 'USA',
    FR: 'FRA',
    IT: 'ITA',
    ES: 'ESP',
    NL: 'NLD',
    BE: 'BEL',
    HR: 'HRV',
    SI: 'SVN',
};

export function isSupportedGoPayV4Currency(currency: string): currency is GoPayV4Currency {
    return (SUPPORTED_V4_CURRENCIES as readonly string[]).includes(currency);
}

export function toIso3CountryCode(country?: string | null): string | undefined {
    if (!country || typeof country !== 'string') return undefined;
    const normalized = country.trim().toUpperCase();
    if (normalized.length === 3 && /^[A-Z]{3}$/.test(normalized)) {
        return normalized;
    }
    return ISO2_TO_ISO3[normalized];
}

export function resolveGoPayV4Environment(): GoPayEnvironment {
    const explicit = (process.env.GOPAY_V4_ENV || '').trim().toLowerCase();
    if (explicit === 'sandbox') return 'sandbox';
    if (explicit === 'production') return 'production';
    const apiUrl = (process.env.GOPAY_V4_API_URL || process.env.GOPAY_API_URL || '').toLowerCase();
    return apiUrl.includes('sandbox') ? 'sandbox' : 'production';
}

export function getGoPayV4Credentials() {
    const goId = (process.env.GOPAY_V4_GO_ID || process.env.GOPAY_GO_ID || '').trim();
    const clientId = (process.env.GOPAY_V4_CLIENT_ID || process.env.GOPAY_CLIENT_ID || '').trim();
    const clientSecret = (process.env.GOPAY_V4_CLIENT_SECRET || process.env.GOPAY_CLIENT_SECRET || '').trim();
    const shareableKey = (process.env.GOPAY_SHAREABLE_KEY || '').trim();
    const baseUrl = (process.env.GOPAY_V4_API_URL || '').trim() || undefined;
    return {
        goId,
        clientId,
        clientSecret,
        shareableKey,
        baseUrl,
        environment: resolveGoPayV4Environment(),
    };
}

export function isGoPayV4Configured(): boolean {
    if ((process.env.GOPAY_V4_ENABLED || '').trim().toLowerCase() === 'false') {
        return false;
    }
    const { goId, clientId, clientSecret, shareableKey } = getGoPayV4Credentials();
    return Boolean(shareableKey && goId && clientId && clientSecret);
}

export function hasGoPayV4ClientCredentials(): boolean {
    const { clientId, clientSecret } = getGoPayV4Credentials();
    return Boolean(clientId && clientSecret);
}

export interface CreateGoPayV4SessionInput {
    orderNumber: string;
    finalTotal: number;
    currencyCode: GoPayV4Currency;
    email: string;
    origin: string;
    deliveryInfo?: Record<string, any> | null;
}

export async function createGoPayV4PaymentSession(input: CreateGoPayV4SessionInput) {
    const { goId, clientId, clientSecret, shareableKey, baseUrl, environment } = getGoPayV4Credentials();
    const sdk = createGoPaySDK({
        environment,
        ...(baseUrl ? { baseUrl } : {}),
        shareableKey,
        userAgentSuffix: 'boostup-eshop/1.0',
    });

    await sdk.authenticate({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: clientSecret,
        scope: combineScopes(
            GoPayScopes.PAYMENT_WRITE,
            GoPayScopes.PAYMENT_READ,
            GoPayScopes.CARD_WRITE
        ),
    });

    const amountMinor =
        input.currencyCode === 'HUF'
            ? Math.round(input.finalTotal) * 100
            : Math.round(input.finalTotal * 100);

    const delivery = input.deliveryInfo || {};
    const street = [delivery.street, delivery.houseNumber]
        .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
        .map((part) => part.trim())
        .join(' ');
    const countryCode = toIso3CountryCode(delivery.country);

    const payment = await sdk.createPayment(String(goId), {
        amount: amountMinor,
        currency: input.currencyCode,
        order_number: input.orderNumber,
        order_description: `Objednavka ${input.orderNumber}`,
        customer: {
            email: input.email,
            ...(delivery.firstName ? { first_name: String(delivery.firstName).trim() } : {}),
            ...(delivery.lastName ? { last_name: String(delivery.lastName).trim() } : {}),
            ...(delivery.phone ? { phone_number: String(delivery.phone).trim() } : {}),
            ...(delivery.city ? { city: String(delivery.city).trim() } : {}),
            ...(street ? { street } : {}),
            ...(delivery.zip ? { postal_code: String(delivery.zip).trim() } : {}),
            ...(countryCode ? { country_code: countryCode } : {}),
        },
        callback: {
            return_url: `${input.origin}/payment/success?orderNumber=${encodeURIComponent(input.orderNumber)}&amount=${input.finalTotal}&provider=gopay`,
            notification_url: `${input.origin}/api/gopay-webhook`,
        },
    });

    const browserKeys = sdk.getBrowserKeys();

    return {
        mode: 'v4' as const,
        id: payment.id,
        paymentId: payment.id,
        paymentSecret: payment.payment_secret,
        shareableKey: browserKeys.shareable_key,
        clientId: browserKeys.client_id,
        environment,
        gw_url: payment.gw_url,
    };
}

export async function verifyAndFetchGoPayV4Webhook(
    rawBody: string,
    signatureHeader: string | null | undefined
) {
    if (!signatureHeader || !signatureHeader.trim()) {
        throw new GoPaySDKError('Missing X-GoPay-Signature header', {
            errorCode: GoPayErrorCodes.WEBHOOK_INVALID,
        });
    }

    const { clientId, clientSecret, baseUrl, environment } = getGoPayV4Credentials();
    const sdk = createGoPaySDK({
        environment,
        ...(baseUrl ? { baseUrl } : {}),
        userAgentSuffix: 'boostup-eshop/1.0',
    });

    await sdk.authenticate({
        grant_type: 'client_credentials',
        client_id: clientId,
        client_secret: clientSecret,
        scope: combineScopes(GoPayScopes.PAYMENT_READ, GoPayScopes.SHARED_READ),
    });

    const event = await sdk.verifyWebhook(rawBody, signatureHeader);
    if (!isKnownEvent(event)) {
        return { event, payment: null };
    }

    if (event.type === 'payments.paid') {
        const payment = await sdk.getPaymentStatus(event.data.payment_id);
        return { event, payment };
    }

    return { event, payment: null };
}
