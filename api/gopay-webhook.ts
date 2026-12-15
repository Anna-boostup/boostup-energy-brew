export const config = {
    runtime: 'edge',
};

import { createClient } from '@supabase/supabase-js';
import { createPacketaPacket } from './_packeta-helper.js';
import {
    GoPayErrorCodes,
    GoPaySDKError,
    hasGoPayV4ClientCredentials,
    verifyAndFetchGoPayV4Webhook,
} from './_lib/gopay-v4.js';
import {
    cancelUnpaidGoPayOrder,
    isGoPayFinalUnpaidState,
    refundPaymentForCancelledOrder,
} from './_lib/gopay-order-state.js';

const supabaseUrl = process.env.VITE_SUPABASE_URL || '';
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
const supabaseAdmin = createClient(
    supabaseUrl,
    supabaseKey,
    {
        auth: {
            autoRefreshToken: false,
            persistSession: false
        }
    }
);

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-gopay-signature',
};

interface FulfillPaidOrderInput {
    orderNumber: string;
    paymentId: string;
    amountMinor: number;
    currency: string;
    payerEmail?: string | null;
}

async function fulfillPaidOrder({
    orderNumber,
    paymentId,
    amountMinor,
    currency,
    payerEmail,
}: FulfillPaidOrderInput) {
    // 0. Zjistit aktuální stav objednávky
    const { data: currentOrder, error: fetchError } = await supabaseAdmin
        .from('orders')
        .select('status, delivery_info')
        .eq('id', orderNumber)
        .single();

    if (fetchError || !currentOrder) {
        console.error('[GoPay Webhook] Could not fetch order:', fetchError);
        throw new Error('Order not found or DB error');
    }

    if (currentOrder.status !== 'pending') {
        console.log(`[GoPay Webhook] Order ${orderNumber} is already ${currentOrder.status}. Skipping update to avoid downgrading status.`);
        return;
    }

    // 1. Update status in DB
    const { error: updateError } = await supabaseAdmin
        .from('orders')
        // Uložit i ověřené ID platby, aby CRM mohlo platbu dohledat a vrátit.
        .update({
            status: 'paid',
            delivery_info: { ...(currentOrder.delivery_info || {}), gopayPaymentId: paymentId },
        })
        .eq('id', orderNumber);

    if (updateError) {
        console.error('[GoPay Webhook] DB Update Error:', updateError);
        throw updateError;
    }

    console.log(`[GoPay Webhook] Order ${orderNumber} updated to PAID`);

    // 2. Log payment in message center for admin notification
    try {
        await supabaseAdmin.from('messages').insert({
            from_email: payerEmail || 'gopay@boostup.cz',
            from_name: 'GoPay Platební Brána',
            subject: `💳 Platba přijata: Objednávka ${orderNumber}`,
            body_text: `Platba pro objednávku ${orderNumber} byla úspěšně přijata přes GoPay.\nID platby: ${paymentId}\nČástka: ${amountMinor / 100} ${currency}`,
            body_html: `<div style="font-family:sans-serif;padding:20px;border-radius:12px;background:#f0fdf4;border:1px solid #bbf7d0">
                <h2 style="color:#166534;margin-top:0">💳 Platba přijata</h2>
                <p>Platba pro objednávku <strong>${orderNumber}</strong> byla úspěšně potvrzena.</p>
                <ul style="list-style:none;padding:0">
                    <li><strong>ID platby:</strong> ${paymentId}</li>
                    <li><strong>Částka:</strong> ${amountMinor / 100} ${currency}</li>
                    <li><strong>Stav:</strong> PAID</li>
                </ul>
            </div>`,
            is_read: false,
            metadata: { type: 'payment_received', orderNumber, paymentId, amount: amountMinor / 100 }
        });
    } catch (msgErr) {
        console.error('[GoPay Webhook] Failed to log message:', msgErr);
    }

    // 3. Zásilkovna - create packet
    const { data: fullOrder } = await supabaseAdmin.from('orders').select('*').eq('id', orderNumber).single();
    if (fullOrder?.delivery_info?.deliveryMethod === 'zasilkovna' && fullOrder?.delivery_info?.packetaPointId && !fullOrder?.packeta_barcode) {
        try {
            const packet = await createPacketaPacket({
                orderNumber: fullOrder.id,
                firstName: fullOrder.delivery_info.firstName,
                lastName: fullOrder.delivery_info.lastName,
                email: fullOrder.customer_email,
                phone: fullOrder.delivery_info.phone,
                packetaPointId: fullOrder.delivery_info.packetaPointId,
                total: fullOrder.total,
            });
            await supabaseAdmin.from('orders').update({
                packeta_barcode: packet.barcode,
                packeta_packet_id: packet.packetId
            }).eq('id', orderNumber);
            console.log(`[GoPay Webhook] Packeta packet created for order ${orderNumber}`);
        } catch (err) {
            console.error(`[GoPay Webhook] Packeta packet creation failed for order ${orderNumber}:`, err);
        }
    }
}

export default async function handler(req: Request) {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders });
    }

    const url = new URL(req.url);
    const signatureHeader = req.headers.get('x-gopay-signature');

    // --- GoPay Payments API v4 Webhook (POST JSON + X-GoPay-Signature) ---
    if (req.method === 'POST' && (signatureHeader !== null || !url.searchParams.get('id'))) {
        if (!hasGoPayV4ClientCredentials()) {
            console.error('[GoPay v4 Webhook] Missing GoPay client credentials');
            return new Response('Service Unavailable', { status: 503, headers: corsHeaders });
        }

        const rawBody = await req.text();
        let verified: Awaited<ReturnType<typeof verifyAndFetchGoPayV4Webhook>>;
        try {
            verified = await verifyAndFetchGoPayV4Webhook(rawBody, signatureHeader);
        } catch (err: any) {
            if (err instanceof GoPaySDKError && err.errorCode === GoPayErrorCodes.WEBHOOK_INVALID) {
                console.warn('[GoPay v4 Webhook] Invalid signature rejected');
                return new Response('Invalid webhook signature', { status: 400, headers: corsHeaders });
            }
            console.error('[GoPay v4 Webhook] Verification deferred (503 for retry):', err?.message || err);
            return new Response('Webhook verification unavailable', { status: 503, headers: corsHeaders });
        }

        try {
            const { event, payment } = verified;
            console.log('[GoPay v4 Webhook] Verified event:', event.type, '| Event ID:', event.id);

            if (payment && payment.state === 'PAID') {
                await fulfillPaidOrder({
                    orderNumber: payment.order_number,
                    paymentId: String(payment.id),
                    amountMinor: payment.amount,
                    currency: payment.currency,
                    payerEmail: payment.customer?.email,
                });
            } else if (payment && isGoPayFinalUnpaidState(payment.state)) {
                // Zákazník platbu nedokončil a GoPay ji zrušil: storno + vrácení zboží na sklad
                await cancelUnpaidGoPayOrder(supabaseAdmin, {
                    orderNumber: payment.order_number,
                    paymentId: String(payment.id),
                    gopayState: payment.state,
                });
            }

            return new Response('OK', { status: 200, headers: corsHeaders });
        } catch (err: any) {
            console.error('[GoPay v4 Webhook Error]', err?.message || err);
            return new Response(`Error: ${err?.message || 'Internal error'}`, { status: 500, headers: corsHeaders });
        }
    }

    // --- GoPay API v3 Notification (GET ?id=...) ---
    const paymentId = url.searchParams.get('id');
    const parentId = url.searchParams.get('parent_id');

    console.log('[GoPay Webhook] Received notification', { paymentId, parentId });

    if (!paymentId) {
        console.warn('[GoPay Webhook] Missing payment id');
        return new Response('Missing payment id', { status: 400, headers: corsHeaders });
    }

    try {
        const baseUrl = (process.env.GOPAY_API_URL || 'https://gate.gopay.cz/api').replace(/\/$/, '');

        const clientId = process.env.GOPAY_CLIENT_ID;
        const clientSecret = process.env.GOPAY_CLIENT_SECRET;
        const auth = btoa(`${clientId}:${clientSecret}`);

        // Get token
        const tokenRes = await fetch(`${baseUrl}/oauth2/token`, {
            method: 'POST',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/x-www-form-urlencoded',
                'Authorization': `Basic ${auth}`
            },
            body: 'grant_type=client_credentials&scope=payment-all'
        });

        if (!tokenRes.ok) throw new Error('GoPay authentication failed');
        const tokenData = await tokenRes.json();
        const accessToken = tokenData.access_token;

        // Get payment status
        const statusRes = await fetch(`${baseUrl}/payments/payment/${paymentId}`, {
            headers: {
                'Accept': 'application/json',
                'Authorization': `Bearer ${accessToken}`
            }
        });

        if (!statusRes.ok) throw new Error('GoPay payment status unavailable');
        const paymentData = await statusRes.json();
        console.log('[GoPay Webhook] Payment status:', paymentData.state, '| Order:', paymentData.order_number);

        if (paymentData.state === 'PAID') {
            if (String(paymentData.id) !== paymentId) throw new Error('GoPay payment ID mismatch');
            // Zaplacená už stornovaná objednávka: peníze automaticky vrátit, nic neodesílat
            const refunded = await refundPaymentForCancelledOrder(supabaseAdmin, {
                orderNumber: paymentData.order_number,
                paymentId: String(paymentId),
                amountMinor: paymentData.amount,
                currency: paymentData.currency,
            });
            if (!refunded) await fulfillPaidOrder({
                orderNumber: paymentData.order_number,
                paymentId: String(paymentId),
                amountMinor: paymentData.amount,
                currency: paymentData.currency,
                payerEmail: paymentData.payer?.contact?.email,
            });
        } else if (isGoPayFinalUnpaidState(paymentData.state)) {
            if (String(paymentData.id) !== paymentId) throw new Error('GoPay payment ID mismatch');
            // Zákazník platbu nedokončil a GoPay ji zrušil: storno + vrácení zboží na sklad
            await cancelUnpaidGoPayOrder(supabaseAdmin, {
                orderNumber: paymentData.order_number,
                paymentId: String(paymentId),
                gopayState: paymentData.state,
            });
        }

        // HTTP 200 required by GoPay to confirm successful notification receipt
        return new Response('OK', { status: 200, headers: corsHeaders });

    } catch (err: any) {
        console.error('[GoPay Webhook Error]', err.message);
        // Return 500 to allow GoPay to retry if it's a transient error
        return new Response(`Error: ${err.message}`, { status: 500, headers: corsHeaders });
    }
}
