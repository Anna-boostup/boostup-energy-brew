/**
 * Stav GoPay platby po návratu zákazníka z platební brány a automatické
 * storno objednávky, kterou GoPay definitivně zrušil (CANCELED / TIMEOUTED).
 *
 * Používá ho návratová stránka (/api/gopay-payment-status) i GoPay webhook.
 * Kód běží v edge runtime: jen fetch/btoa, žádné Node API.
 */

export type GoPayReturnResult = 'paid' | 'processing' | 'unpaid' | 'cancelled' | 'unknown';

export interface GoPayV3Payment {
    id: number | string;
    state?: string;
    order_number?: string;
    gw_url?: string;
    payment_instrument?: string;
}

/** Stavy, ve kterých už platba u GoPay nikdy neproběhne. */
export function isGoPayFinalUnpaidState(state?: string | null): boolean {
    return state === 'CANCELED' || state === 'TIMEOUTED';
}

/** Převod stavu GoPay na to, co má zákazník vidět po návratu z brány. */
export function classifyGoPayPayment(payment: Pick<GoPayV3Payment, 'state' | 'payment_instrument'>): GoPayReturnResult {
    switch (payment.state) {
        case 'PAID':
            return 'paid';
        case 'AUTHORIZED':
            return 'processing';
        case 'PAYMENT_METHOD_CHOSEN':
            // Bankovní převod přes GoPay: zákazník zaplatil v bance, peníze ještě nedorazily.
            return payment.payment_instrument === 'BANK_ACCOUNT' ? 'processing' : 'unpaid';
        case 'CREATED':
            return 'unpaid';
        default:
            return isGoPayFinalUnpaidState(payment.state) ? 'cancelled' : 'unknown';
    }
}

/** Načte platbu přes GoPay REST API v3. Při chybě vyhodí výjimku. */
export async function fetchGoPayV3Payment(paymentId: string): Promise<GoPayV3Payment> {
    const baseUrl = (process.env.GOPAY_API_URL || 'https://gate.gopay.cz/api').replace(/\/$/, '');
    const auth = btoa(`${process.env.GOPAY_CLIENT_ID}:${process.env.GOPAY_CLIENT_SECRET}`);

    const tokenRes = await fetch(`${baseUrl}/oauth2/token`, {
        method: 'POST',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${auth}`,
        },
        body: 'grant_type=client_credentials&scope=payment-all',
    });
    if (!tokenRes.ok) throw new Error('GoPay authentication failed');
    const { access_token: accessToken } = await tokenRes.json();

    const statusRes = await fetch(`${baseUrl}/payments/payment/${encodeURIComponent(paymentId)}`, {
        headers: { 'Accept': 'application/json', 'Authorization': `Bearer ${accessToken}` },
    });
    if (!statusRes.ok) throw new Error('GoPay payment status unavailable');
    return await statusRes.json();
}

interface StoredOrderItem {
    sku?: string;
    quantity?: number;
    mixConfiguration?: Record<string, number | string | null | undefined> | null;
}

const KNOWN_FLAVOR_KEYS = ['ginger', 'apple', 'currant', 'berry', 'lemon', 'red', 'silky'];

function resolveFlavorKey(raw: string): string | null {
    const lower = raw.trim().toLowerCase();
    if (!lower || lower === 'mix') return null;
    const known = KNOWN_FLAVOR_KEYS.find(k => lower.includes(k));
    if (known) return known;
    return /^[a-z0-9-]+$/.test(lower) ? lower : null;
}

function packSizeFromSku(sku: string): number {
    const parts = sku.split('-');
    return parseInt(parts[parts.length - 1], 10) || 1;
}

/** Kolik lahviček které příchutě pokladna při objednávce odepsala ze skladu. */
export function bottlesPerFlavor(items: StoredOrderItem[]): Record<string, number> {
    const totals: Record<string, number> = {};
    for (const item of items || []) {
        const quantity = Number(item.quantity) || 0;
        if (quantity <= 0) continue;
        if (item.mixConfiguration) {
            for (const [flavor, count] of Object.entries(item.mixConfiguration)) {
                const n = Number(count) || 0;
                if (n > 0) totals[flavor] = (totals[flavor] || 0) + n * quantity;
            }
        } else if (item.sku) {
            const parts = item.sku.split('-');
            const flavor = resolveFlavorKey(parts.slice(0, -1).join('-') || item.sku);
            if (flavor) totals[flavor] = (totals[flavor] || 0) + quantity * packSizeFromSku(item.sku);
        }
    }
    return totals;
}

/** Počet balení podle velikosti (pro vrácení obalů, stejně jako při odpisu v e-shopu). */
export function packsPerSize(items: StoredOrderItem[]): Record<number, number> {
    const packs: Record<number, number> = {};
    for (const item of items || []) {
        const quantity = Number(item.quantity) || 0;
        if (quantity <= 0) continue;
        let size = 1;
        if (item.mixConfiguration) {
            size = Object.values(item.mixConfiguration).reduce<number>((sum, n) => sum + (Number(n) || 0), 0) || 1;
        } else if (item.sku) {
            size = packSizeFromSku(item.sku);
        }
        packs[size] = (packs[size] || 0) + quantity;
    }
    return packs;
}

// Minimální podoba Supabase klienta, kterou potřebujeme (kvůli testům bez sítě).
type SupabaseLike = { from: (table: string) => any; rpc: (fn: string, args: Record<string, unknown>) => any };

export interface CancelUnpaidOrderInput {
    orderNumber: string;
    paymentId: string;
    gopayState: string;
    /** Zákazník objednávku nahradil novou: stornovat i s ještě otevřenou platbou. */
    resubmitted?: boolean;
}

/**
 * Stornuje čekající objednávku, jejíž platbu GoPay zrušil nebo nechal vypršet,
 * a vrátí na sklad lahvičky i obaly. Stornuje jen objednávku, která pořád čeká
 * na platbu a jejíž aktuální GoPay platba je právě ta zrušená.
 * Vrací true, pokud objednávku opravdu stornovala.
 */
export async function cancelUnpaidGoPayOrder(
    supabaseAdmin: SupabaseLike,
    { orderNumber, paymentId, gopayState, resubmitted = false }: CancelUnpaidOrderInput,
): Promise<boolean> {
    const allowed = isGoPayFinalUnpaidState(gopayState)
        || (resubmitted && classifyGoPayPayment({ state: gopayState }) === 'unpaid');
    if (!allowed) return false;

    const { data: order, error: fetchError } = await supabaseAdmin
        .from('orders')
        .select('status, items, delivery_info')
        .eq('id', orderNumber)
        .maybeSingle();
    if (fetchError) throw fetchError;
    if (!order || order.status !== 'pending') return false;

    const storedPaymentId = order.delivery_info?.gopayPaymentId;
    if (storedPaymentId == null || String(storedPaymentId) !== String(paymentId)) {
        // Objednávka má jinou (novější) platbu nebo žádnou: nesahat na ni.
        return false;
    }

    const { data: changed, error: updateError } = await supabaseAdmin
        .from('orders')
        .update({
            status: 'cancelled',
            delivery_info: {
                ...(order.delivery_info || {}),
                autoCancelledAt: new Date().toISOString(),
                autoCancelReason: isGoPayFinalUnpaidState(gopayState)
                    ? (gopayState === 'TIMEOUTED' ? 'gopay_timeouted' : 'gopay_canceled')
                    : 'customer_resubmitted',
            },
        })
        .eq('id', orderNumber)
        .eq('status', 'pending')
        .select('id')
        .maybeSingle();
    if (updateError) throw updateError;
    if (!changed) return false; // mezitím ji změnil někdo jiný

    console.log(`[GoPay] Order ${orderNumber} auto-cancelled (${gopayState}), returning stock`);

    // Storno už proběhlo: chyby při vracení skladu jen zalogujeme, ať webhook
    // neopakuje akci, která by podruhé už nic nevrátila.
    try {
        const totals = bottlesPerFlavor(order.items || []);
        const flavors = Object.keys(totals);
        if (flavors.length > 0) {
            const { data: inventory } = await supabaseAdmin.from('inventory').select('sku').in('sku', flavors);
            const known = new Set((inventory || []).map((row: { sku: string }) => row.sku));
            for (const [sku, amount] of Object.entries(totals)) {
                if (amount <= 0 || !known.has(sku)) continue;
                const { error } = await supabaseAdmin.rpc('handle_stock_movement', {
                    p_sku: sku,
                    p_type: 'restock',
                    p_amount: amount,
                    p_note: `Storno obj. ${orderNumber} (nezaplaceno)`,
                });
                if (error) console.error(`[GoPay] Stock return failed for ${sku} / ${orderNumber}:`, error.message);
            }
        }
    } catch (err) {
        console.error(`[GoPay] Stock return failed for order ${orderNumber}:`, err);
    }

    try {
        const { data: rules } = await supabaseAdmin.from('packaging_rules').select('pack_size, material_id, quantity_required');
        for (const [sizeStr, packs] of Object.entries(packsPerSize(order.items || []))) {
            for (const rule of (rules || []).filter((r: { pack_size: number }) => r.pack_size === Number(sizeStr))) {
                const { error } = await supabaseAdmin.rpc('handle_manufacture_movement', {
                    p_material_id: rule.material_id,
                    p_type: 'restock',
                    p_amount: packs * Number(rule.quantity_required),
                    p_note: `Storno obj. ${orderNumber} - vrácení obalu`,
                });
                if (error) console.error(`[GoPay] Packaging return failed for ${orderNumber}:`, error.message);
            }
        }
    } catch (err) {
        console.error(`[GoPay] Packaging return failed for order ${orderNumber}:`, err);
    }

    return true;
}

/**
 * Pojistka proti platbě, kterou nikdo nečeká: GoPay potvrdí zaplacení
 * - objednávky, která už je stornovaná (zákazník dokončil platbu, kterou jsme
 *   mezitím zrušili), nebo
 * - objednávky, která už je zaplacená jinou platbou (zákazník zaplatil dvakrát).
 * Vrátíme mu celou částku a necháme v CRM zprávu. Vrací true, pokud se o
 * platbu postarala (zaplacenou objednávku pak už nezpracovávat).
 */
export async function refundPaymentForCancelledOrder(
    supabaseAdmin: SupabaseLike,
    { orderNumber, paymentId, amountMinor, currency }: { orderNumber: string; paymentId: string; amountMinor: number; currency: string },
    refund: (paymentId: string, amountMinor: number) => Promise<void> = refundGoPayV3Payment,
): Promise<boolean> {
    const { data: order, error } = await supabaseAdmin
        .from('orders')
        .select('status, delivery_info')
        .eq('id', orderNumber)
        .maybeSingle();
    if (error) throw error;
    if (!order || order.status === 'pending') return false;

    const storedPaymentId = order.delivery_info?.gopayPaymentId;
    const isCancelled = order.status === 'cancelled';
    const isOtherPayment = storedPaymentId != null && String(storedPaymentId) !== String(paymentId);
    // Stornovaná: vracíme platbu této objednávky. Zaplacená: jen jinou, druhou platbu.
    if (isCancelled ? isOtherPayment : !isOtherPayment) return false;
    const refunded: string[] = (order.delivery_info?.refundedPaymentIds || []).map(String);
    if (refunded.includes(String(paymentId))) return true; // už vráceno

    await refund(paymentId, amountMinor);

    await supabaseAdmin
        .from('orders')
        .update({
            delivery_info: {
                ...(order.delivery_info || {}),
                refundedPaymentIds: [...refunded, String(paymentId)],
                lateRefundedAt: new Date().toISOString(),
            },
        })
        .eq('id', orderNumber);

    try {
        await supabaseAdmin.from('messages').insert({
            from_email: 'gopay@boostup.cz',
            from_name: 'GoPay Platební Brána',
            subject: `↩️ Platba vrácena: ${isCancelled ? 'stornovaná' : 'už zaplacená'} objednávka ${orderNumber}`,
            body_text: `Zákazník zaplatil ${isCancelled ? 'už stornovanou' : 'podruhé už zaplacenou'} objednávku ${orderNumber}. Platbu ${paymentId} (${amountMinor / 100} ${currency}) jsme automaticky vrátili celou.`,
            body_html: `<p>Zákazník zaplatil ${isCancelled ? 'už stornovanou' : 'podruhé už zaplacenou'} objednávku <strong>${orderNumber}</strong>.</p><p>Platbu <strong>${paymentId}</strong> (${amountMinor / 100} ${currency}) jsme automaticky vrátili celou.</p>`,
            is_read: false,
            metadata: { type: isCancelled ? 'payment_refunded_after_cancel' : 'duplicate_payment_refunded', orderNumber, paymentId, amount: amountMinor / 100 },
        });
    } catch (msgErr) {
        console.error('[GoPay] Failed to log late refund message:', msgErr);
    }

    console.log(`[GoPay] Payment ${paymentId} for cancelled order ${orderNumber} refunded`);
    return true;
}

/** Celá refundace platby přes GoPay REST API v3. Při neúspěchu vyhodí výjimku (webhook to zkusí znovu). */
export async function refundGoPayV3Payment(paymentId: string, amountMinor: number): Promise<void> {
    if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) throw new Error('Invalid GoPay refund amount');
    const baseUrl = (process.env.GOPAY_API_URL || 'https://gate.gopay.cz/api').replace(/\/$/, '');
    const auth = btoa(`${process.env.GOPAY_CLIENT_ID}:${process.env.GOPAY_CLIENT_SECRET}`);
    const tokenRes = await fetch(`${baseUrl}/oauth2/token`, {
        method: 'POST',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Basic ${auth}`,
        },
        body: 'grant_type=client_credentials&scope=payment-all',
    });
    if (!tokenRes.ok) throw new Error('GoPay authentication failed');
    const { access_token: accessToken } = await tokenRes.json();

    const res = await fetch(`${baseUrl}/payments/payment/${encodeURIComponent(paymentId)}/refund`, {
        method: 'POST',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/x-www-form-urlencoded',
            'Authorization': `Bearer ${accessToken}`,
        },
        body: new URLSearchParams({ amount: String(amountMinor) }),
    });
    if (!res.ok) throw new Error('GoPay refund rejected');
    const result = await res.json();
    if (String(result.id) !== String(paymentId) || result.result !== 'FINISHED') {
        throw new Error('GoPay refund not finished');
    }
}
