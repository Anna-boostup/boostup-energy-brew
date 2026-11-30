import { v4 as uuidv4 } from 'uuid';
import { calculateSecureOrderTotal } from './_lib/secure-calculator.js';
import { checkRateLimit } from './_rate-limit.js';

// GoPay API URLs
const GOPAY_URL_SANDBOX = 'https://gw.sandbox.gopay.com/api';
const GOPAY_URL_PROD = 'https://gate.gopay.cz/api';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export const config = {
    runtime: 'edge',
};

async function getAccessToken(clientId: string, clientSecret: string, baseUrl: string) {
    const auth = btoa(`${clientId}:${clientSecret}`);

    const response = await fetch(`${baseUrl}/oauth2/token`, {
        method: 'POST',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${auth}`
        },
        body: 'grant_type=client_credentials&scope=payment-all'
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error_description || 'Failed to obtain GoPay access token');
    }

    return await response.json();
}

export default async function handler(req: Request) {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    if (req.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405, headers: corsHeaders });
    }

    // --- RATE LIMITING ---
    const { success: rateLimitSuccess } = await checkRateLimit(req, 'gopay-create');
    if (!rateLimitSuccess) {
        return new Response(JSON.stringify({ error: 'Too many requests. Please try again later.' }), { 
            status: 429, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Retry-After': '60' } 
        });
    }

    try {
        const body = await req.json();
        const { orderNumber, total, customerEmail, customerName, items } = body;
        
        const origin = req.headers.get('origin') || 'https://drinkboostup.cz';

        // --- BEZPEČNÝ PŘEPOČET CENY ---
        let finalTotal = total || 0;
        let secureItems = items;
        let currencyCode = 'CZK';
        try {
            const secureData = await calculateSecureOrderTotal(orderNumber, items);
            finalTotal = secureData.finalTotal;
            secureItems = secureData.secureItems;
            currencyCode = secureData.currencyCode;
        } catch (err: any) {
             console.error('[GoPay Secure Calc Error]', err);
             return new Response(JSON.stringify({ error: 'Failed to validate order pricing' }), {
                 status: 400,
                 headers: { ...corsHeaders, 'Content-Type': 'application/json' },
             });
        }

        // TEST MODE BYPASS
        if (process.env.IS_TEST_MODE === 'true') {
            console.log(`[GoPay] TEST MODE ACTIVE. Bypassing gateway for order ${orderNumber}`);
            return new Response(JSON.stringify({ 
                gw_url: `${origin}/payment/success?orderNumber=${orderNumber}&amount=${finalTotal}&provider=gopay&status=paid_test`,
                id: `TEST_${orderNumber}`,
                paymentId: `TEST_${orderNumber}` 
            }), {
                status: 200,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        console.log('[ENV Check]', { goId: process.env.GOPAY_GO_ID });
        console.log('[GoPay Debug]', { customerName, customerEmail });

        // Use GOPAY_API_URL from env if set, fall back to production gateway
        const baseUrl = (process.env.GOPAY_API_URL || 'https://gate.gopay.cz/api').replace(/\/$/, '');

        const goId = process.env.GOPAY_GO_ID;
        const clientId = process.env.GOPAY_CLIENT_ID;
        const clientSecret = process.env.GOPAY_CLIENT_SECRET;

        console.log(`[GoPay] Creating payment for order ${orderNumber}, baseUrl: ${baseUrl}`);

        const tokenData = await getAccessToken(clientId!, clientSecret!, baseUrl);
        console.log('[GoPay Token Response]', JSON.stringify(tokenData));
        const accessToken = tokenData.access_token;

        // NOTE: target omitted — the one payment that reached GoPay (ID 3297672027) had no target.
        // With target, sandbox consistently returns go_id: INVALID despite correct GoID.
        const paymentData: any = {
            target: {
                type: 'ACCOUNT',
                goid: Number(goId)  // GoPay npm SDK uses 'goid' (no underscore)
            },
            payer: {
                default_payment_instrument: 'PAYMENT_CARD',
                allowed_payment_instruments: ['PAYMENT_CARD', 'BANK_ACCOUNT', 'APPLE_PAY', 'GPAY']
            },
            amount: Math.round(finalTotal * 100),
            currency: currencyCode,
            order_number: orderNumber,
            order_description: `Objednavka ${orderNumber}`,
            items: [
                ...secureItems.map((item: any) => ({
                    // eslint-disable-next-line no-control-regex
                    name: item.name.replace(/[^\x00-\xFF\u0100-\u017F]/g, '').trim(),
                    amount: Math.round(item.price * item.quantity * 100),
                    count: item.quantity
                })),
                ...(finalTotal > secureItems.reduce((acc: number, item: any) => acc + (item.price * item.quantity), 0) ? [{
                    name: 'Doprava',
                    amount: Math.round((finalTotal - secureItems.reduce((acc: number, item: any) => acc + (item.price * item.quantity), 0)) * 100),
                    count: 1
                }] : [])
            ],
            callback: {
                return_url: `${origin}/payment/success?orderNumber=${orderNumber}&amount=${finalTotal}&provider=gopay`,
                notification_url: `${origin}/api/gopay-webhook`
            },
            lang: 'CS'
        };

        console.log(`[GoPay Data Check] Total Amount: ${paymentData.amount}`);

        console.log(`[GoPay Full Request Payload]:`, JSON.stringify(paymentData, null, 2));

        const response = await fetch(`${baseUrl}/payments/payment`, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${accessToken}`
            },
            body: JSON.stringify(paymentData)
        });

        const data = await response.json();
        console.log(`[GoPay Full Response]:`, JSON.stringify(data, null, 2));

        if (!response.ok) {
            console.error('[GoPay Error Response]', data);
            // Return full error details to frontend for debugging
            return new Response(JSON.stringify({ 
                error: `GoPay Error: ${JSON.stringify(data)}` 
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        return new Response(JSON.stringify({ 
            gw_url: data.gw_url,
            id: data.id,
            paymentId: data.id 
        }), {
            status: 200,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });

    } catch (error: any) {
        console.error('[GoPay Backend Error]', error);
        return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
    }
}
