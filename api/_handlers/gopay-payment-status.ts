import { createClient } from '@supabase/supabase-js';
import { checkRateLimit } from '../_rate-limit.js';
import {
    cancelUnpaidGoPayOrder,
    classifyGoPayPayment,
    fetchGoPayV3Payment,
    type GoPayReturnResult,
} from '../_lib/gopay-order-state.js';

/**
 * GET /api/gopay-payment-status?orderNumber=BUP...&id=<GoPay payment id>
 * POST /api/gopay-payment-status  { orderNumber, id, action: 'abandon' }
 *   Zákazník se vrátil bez zaplacení a objednávku v pokladně změnil, takže vznikla
 *   nová. Původní nezaplacenou objednávku stornujeme a zboží vrátíme na sklad.
 *
 * Návratová stránka a pokladna se ptají, jak dopadla platba po návratu z GoPay.
 * Odpověď prozradí jen výsledek (zaplaceno / nezaplaceno / zrušeno) a to jen
 * tomu, kdo zná číslo objednávky i ID její platby.
 */

const supabaseAdmin = createClient(
    process.env.VITE_SUPABASE_URL || '',
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || '',
    { auth: { autoRefreshToken: false, persistSession: false } },
);

function json(body: { result: GoPayReturnResult; gwUrl?: string }, status = 200) {
    return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    });
}

export default async function handler(req: Request): Promise<Response> {
    if (req.method !== 'GET' && req.method !== 'POST') return json({ result: 'unknown' }, 405);

    const { success } = await checkRateLimit(req, 'gopay-payment-status');
    if (!success) return json({ result: 'unknown' }, 429);

    const url = new URL(req.url);
    let params: Record<string, unknown> = Object.fromEntries(url.searchParams);
    if (req.method === 'POST') {
        try {
            params = await req.json();
        } catch {
            return json({ result: 'unknown' }, 400);
        }
        if (params.action !== 'abandon') return json({ result: 'unknown' }, 400);
    }
    const abandon = req.method === 'POST';
    const orderNumber = String(params.orderNumber ?? '').trim();
    const paymentId = String(params.id ?? '').trim();
    if (!/^[A-Za-z0-9-]{4,40}$/.test(orderNumber) || !/^\d{1,20}$/.test(paymentId)) {
        return json({ result: 'unknown' }, 400);
    }

    const { data: order, error } = await supabaseAdmin
        .from('orders')
        .select('status, delivery_info')
        .eq('id', orderNumber)
        .maybeSingle();
    if (error) {
        console.error('[GoPay status] Order lookup failed:', error.message);
        return json({ result: 'unknown' }, 503);
    }
    if (!order) return json({ result: 'unknown' }, 404);

    const storedPaymentId = order.delivery_info?.gopayPaymentId;
    if (storedPaymentId != null && String(storedPaymentId) !== paymentId) {
        return json({ result: 'unknown' }, 404);
    }

    if (order.status === 'cancelled') return json({ result: 'cancelled' });
    if (order.status !== 'pending') return json({ result: 'paid' });

    let payment;
    try {
        payment = await fetchGoPayV3Payment(paymentId);
    } catch (err: any) {
        console.error('[GoPay status] GoPay inquiry failed:', err?.message || err);
        return json({ result: 'unknown' }, 503);
    }
    if (String(payment.id) !== paymentId || payment.order_number !== orderNumber) {
        return json({ result: 'unknown' }, 404);
    }

    const result = classifyGoPayPayment(payment);
    if (result === 'cancelled' || (abandon && result === 'unpaid')) {
        try {
            const cancelled = await cancelUnpaidGoPayOrder(supabaseAdmin, {
                orderNumber,
                paymentId,
                gopayState: String(payment.state),
                resubmitted: abandon,
            });
            if (abandon) return json({ result: cancelled ? 'cancelled' : result });
        } catch (err: any) {
            // Webhook to při další notifikaci zkusí znovu; zákazník výsledek vidí i tak.
            console.error('[GoPay status] Auto-cancel failed:', err?.message || err);
        }
    }

    return json(result === 'unpaid' && payment.gw_url ? { result, gwUrl: payment.gw_url } : { result });
}
