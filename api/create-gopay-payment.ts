import { createClient } from '@supabase/supabase-js';
import { calculateSecureOrderTotal } from './_lib/secure-calculator.js';
import {
    createGoPayV4PaymentSession,
    GoPayHTTPError,
    isGoPayV4Configured,
    isSupportedGoPayV4Currency,
} from './_lib/gopay-v4.js';
import { checkRateLimit } from './_rate-limit.js';

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

export const config = {
    runtime: 'edge',
};

const supabaseAdmin = createClient(
    process.env.VITE_SUPABASE_URL || '',
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || '',
    { auth: { autoRefreshToken: false, persistSession: false } }
);

/**
 * Uloží ID platby GoPay k objednávce na serveru. Zákazník v prohlížeči nemá
 * oprávnění objednávku upravit (RLS), takže zápis z pokladny tiše neproběhne
 * a CRM pak nemá podle čeho platbu dohledat, stornovat ani vrátit.
 * Chyba zápisu nesmí zablokovat platbu; webhook ID doplní při zaplacení.
 */
async function rememberGoPayPaymentId(orderNumber: string, paymentId: string) {
    try {
        const { data: current, error } = await supabaseAdmin
            .from('orders')
            .select('status, delivery_info')
            .eq('id', orderNumber)
            .single();
        if (error || !current || current.status !== 'pending') return;
        const { error: updateError } = await supabaseAdmin
            .from('orders')
            .update({ delivery_info: { ...(current.delivery_info || {}), gopayPaymentId: paymentId } })
            .eq('id', orderNumber)
            .eq('status', 'pending');
        if (updateError) console.error('[GoPay] Failed to store payment ID', { orderNumber });
    } catch {
        console.error('[GoPay] Failed to store payment ID', { orderNumber });
    }
}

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
        const { orderNumber, items, preferV4 } = body;
        
        const origin = req.headers.get('origin') || 'https://drinkboostup.cz';

        // --- BEZPEČNÝ PŘEPOČET CENY ---
        let secureData: Awaited<ReturnType<typeof calculateSecureOrderTotal>>;
        try {
            secureData = await calculateSecureOrderTotal(orderNumber, items);
        } catch (err: any) {
             console.error('[GoPay Secure Calc Error]', err);
             return new Response(JSON.stringify({ error: 'Failed to validate order pricing' }), {
                 status: 400,
                 headers: { ...corsHeaders, 'Content-Type': 'application/json' },
             });
        }
        const { finalTotal, secureItems, currencyCode, order } = secureData;

        // Platit jde jen objednávku, která na platbu čeká (ne stornovanou ani zaplacenou)
        if (order?.status !== 'pending') {
            return new Response(JSON.stringify({
                error: 'Tuto objednávku už nelze zaplatit. Odešlete prosím objednávku znovu.',
                code: 'ORDER_NOT_PAYABLE',
            }), {
                status: 409,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        // TEST MODE BYPASS
        if (process.env.IS_TEST_MODE === 'true') {
            console.log(`[GoPay] TEST MODE ACTIVE. Bypassing gateway for order ${orderNumber}`);
            return new Response(JSON.stringify({ 
                mode: 'test',
                gw_url: `${origin}/payment/success?orderNumber=${orderNumber}&amount=${finalTotal}&provider=gopay&status=paid_test`,
                id: `TEST_${orderNumber}`,
                paymentId: `TEST_${orderNumber}` 
            }), {
                status: 200,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        const email = typeof order.customer_email === 'string' ? order.customer_email.trim() : '';
        if (!email) {
            return new Response(JSON.stringify({ error: 'V objednávce chybí e-mail pro platbu.' }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }
        const paymentMethod = order.delivery_info?.paymentMethod;

        // --- GoPay Payments API v4 (přímé Apple Pay / Google Pay v pokladně bez přesměrování) ---
        const isWalletPayment = paymentMethod === 'apple_pay' || paymentMethod === 'google_pay';
        if (isWalletPayment && preferV4 !== false && isGoPayV4Configured() && isSupportedGoPayV4Currency(currencyCode)) {
            console.log(`[GoPay v4] Creating payment for order ${orderNumber} (${paymentMethod || 'card'})`);
            try {
                const v4Session = await createGoPayV4PaymentSession({
                    orderNumber,
                    finalTotal,
                    currencyCode,
                    email,
                    origin,
                    deliveryInfo: order.delivery_info,
                });
                await rememberGoPayPaymentId(orderNumber, String(v4Session.id));
                return new Response(JSON.stringify(v4Session), {
                    status: 200,
                    headers: {
                        ...corsHeaders,
                        'Content-Type': 'application/json',
                        'Cache-Control': 'no-store',
                    },
                });
            } catch (v4Err: any) {
                if (v4Err instanceof GoPayHTTPError) {
                    console.error('[GoPay v4] Payment creation rejected', {
                        status: (v4Err as { status?: number }).status,
                        orderNumber,
                    });
                    return new Response(JSON.stringify({
                        error: 'GoPay platbu nepřijal. Zkuste to znovu nebo zvolte jiný způsob platby.',
                    }), {
                        status: 400,
                        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                    });
                }
                throw v4Err;
            }
        }

        // --- Fallback: GoPay REST API v3 (přesměrování na gw_url) ---
        const instrument = paymentMethod === 'apple_pay' ? 'APPLE_PAY'
            : paymentMethod === 'google_pay' ? 'GPAY' : 'PAYMENT_CARD';

        // Use GOPAY_API_URL from env if set, fall back to production gateway
        const baseUrl = (process.env.GOPAY_API_URL || 'https://gate.gopay.cz/api').replace(/\/$/, '');

        const goId = process.env.GOPAY_GO_ID;
        const clientId = process.env.GOPAY_CLIENT_ID;
        const clientSecret = process.env.GOPAY_CLIENT_SECRET;

        console.log(`[GoPay] Creating payment for order ${orderNumber}, baseUrl: ${baseUrl}`);

        const tokenData = await getAccessToken(clientId!, clientSecret!, baseUrl);
        const accessToken = tokenData.access_token;

        const paymentData: any = {
            target: {
                type: 'ACCOUNT',
                goid: Number(goId)  // GoPay npm SDK uses 'goid' (no underscore)
            },
            payer: {
                contact: { email },
                default_payment_instrument: instrument,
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
        if (!response.ok) {
            console.error('[GoPay] Payment creation rejected', { status: response.status, orderNumber });
            return new Response(JSON.stringify({ 
                error: 'GoPay platbu nepřijal. Zkuste to znovu nebo zvolte jiný způsob platby.'
            }), {
                status: 400,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            });
        }

        await rememberGoPayPaymentId(orderNumber, String(data.id));

        return new Response(JSON.stringify({ 
            mode: 'v3',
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
