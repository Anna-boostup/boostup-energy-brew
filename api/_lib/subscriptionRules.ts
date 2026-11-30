// Čisté (bez závislostí) pravidlové funkce pro správu předplatného.
// Sdílené mezi API handlery (subscription-manage) a unit testy.
// Všechny funkce přijímají volitelné `now` kvůli deterministickému testování.

export const MIN_DAYS_BEFORE = 5;
export const VALID_SHIPPING_METHODS = ['personal', 'zasilkovna', 'courier'] as const;
export type ShippingMethod = typeof VALID_SHIPPING_METHODS[number];

export interface SubscriptionLike {
    status?: string | null;
    stripe_subscription_id?: string | null;
    next_delivery_date?: string | null;
    last_date_change_at?: string | null;
    last_shipping_change_at?: string | null;
    items?: any[] | null;
}

export interface GuardResult {
    ok: boolean;
    error?: string;
    status?: number;
}

const OK: GuardResult = { ok: true };

/** Počet celých dní od `now` do zadaného data. null pro prázdné / neplatné datum. */
export function daysUntil(dateStr: string | null | undefined, now: number = Date.now()): number | null {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    return Math.floor((d.getTime() - now) / 86400000);
}

/** Spočítá počet lahví z položek (mixConfiguration nebo přípona balení v SKU). */
export function totalBottles(items: any[] | null | undefined): number {
    let n = 0;
    for (const it of (items || [])) {
        const qty = Number(it?.quantity) || 0;
        if (it?.mixConfiguration) {
            const mixSum = Object.values(it.mixConfiguration).reduce<number>(
                (sum, val) => sum + (Number(val) || 0),
                0,
            );
            n += mixSum * qty;
        } else if (it?.sku) {
            const parts = String(it.sku).split('-');
            const pack = parseInt(parts[parts.length - 1]) || 1;
            n += qty * pack;
        } else {
            n += qty;
        }
    }
    return n;
}

/** True, pokud zadané ISO datum spadá do stejného kalendářního měsíce jako `now`. */
export function isSameCalendarMonth(iso: string | null | undefined, now: number = Date.now()): boolean {
    if (!iso) return false;
    const d = new Date(iso);
    if (isNaN(d.getTime())) return false;
    const n = new Date(now);
    return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth();
}

/** Alias pro čitelnost na straně handleru. */
export const changedThisMonth = isSameCalendarMonth;

/** Společná pravidla pro jakoukoli změnu/zrušení předplatného. */
export function checkModifiable(sub: SubscriptionLike, now: number = Date.now()): GuardResult {
    if (sub.status === 'cancelled') return { ok: false, error: 'Předplatné je již zrušené.', status: 400 };
    if (!sub.stripe_subscription_id) return { ok: false, error: 'Předplatné nemá napojení na platby.', status: 400 };
    const dleft = daysUntil(sub.next_delivery_date, now);
    if (dleft !== null && dleft < MIN_DAYS_BEFORE) {
        return { ok: false, error: `Změny lze provést nejpozději ${MIN_DAYS_BEFORE} dní před odesláním.`, status: 400 };
    }
    return OK;
}

/** Pravidla pro změnu data odeslání: 1×/kalendářní měsíc a nové datum ≥ 5 dní. */
export function checkDateChange(sub: SubscriptionLike, newDate: string | null | undefined, now: number = Date.now()): GuardResult {
    if (isSameCalendarMonth(sub.last_date_change_at, now)) {
        return { ok: false, error: 'Datum odeslání lze změnit jen jednou za kalendářní měsíc.', status: 400 };
    }
    const nd = daysUntil(newDate, now);
    if (nd === null || nd < MIN_DAYS_BEFORE) {
        return { ok: false, error: `Nové datum musí být alespoň ${MIN_DAYS_BEFORE} dní od dneška.`, status: 400 };
    }
    return OK;
}

/** Pravidla pro změnu dopravy: 1×/kalendářní měsíc a platná metoda. */
export function checkShippingChange(sub: SubscriptionLike, method: string | null | undefined, now: number = Date.now()): GuardResult {
    if (isSameCalendarMonth(sub.last_shipping_change_at, now)) {
        return { ok: false, error: 'Způsob dopravy lze změnit jen jednou za kalendářní měsíc.', status: 400 };
    }
    if (!method || !VALID_SHIPPING_METHODS.includes(method as ShippingMethod)) {
        return { ok: false, error: 'Neplatný způsob dopravy.', status: 400 };
    }
    return OK;
}


// ---------------------------------------------------------------------------
// Webhook / stav — čisté pomocné funkce (sdílené s api/stripe-webhook.ts)
// ---------------------------------------------------------------------------

export type SubStatus = 'active' | 'paused' | 'cancelled';

/** Mapuje Stripe stav + pause_collection na náš stav předplatného. */
export function mapStripeStatus(stripeStatus?: string | null, hasPauseCollection?: boolean): SubStatus {
    if (stripeStatus === 'canceled' || stripeStatus === 'cancelled') return 'cancelled';
    if (hasPauseCollection) return 'paused';
    return 'active';
}

/** Interval podle počtu měsíců (>= 2 → dvouměsíční). */
export function mapInterval(intervalCount?: number | null): 'monthly' | 'bimonthly' {
    return (Number(intervalCount) || 1) >= 2 ? 'bimonthly' : 'monthly';
}

/** True pro fakturu opakované platby předplatného. */
export function isRenewalInvoice(billingReason?: string | null): boolean {
    return billingReason === 'subscription_cycle';
}

/** True, pokud už byla tato faktura zpracována (idempotence obnovy). */
export function isRenewalProcessed(lastInvoiceId?: string | null, invoiceId?: string | null): boolean {
    return !!lastInvoiceId && !!invoiceId && lastInvoiceId === invoiceId;
}

const KNOWN_SUBSCRIPTION_FLAVORS = ['ginger', 'apple', 'currant', 'berry', 'lemon', 'red', 'silky'] as const;

/** Potřebný sklad (lahvičky po příchutích) z položek objednávky/předplatného. */
export function computeRequiredStock(items: any[] | null | undefined): Record<string, number> {
    const req: Record<string, number> = { lemon: 0, red: 0, silky: 0 };
    for (const item of (items || [])) {
        const qty = Number(item?.quantity) || 0;
        if (item?.mixConfiguration) {
            for (const [key, val] of Object.entries(item.mixConfiguration)) {
                const count = (Number(val) || 0) * qty;
                if (count > 0) {
                    req[key] = (req[key] || 0) + count;
                }
            }
        } else if (item?.sku) {
            const skuStr = String(item.sku);
            const parts = skuStr.split('-');
            const pack = parseInt(parts[parts.length - 1]) || 1;
            const low = skuStr.toLowerCase();
            const lastPart = parts[parts.length - 1];
            const isBoostupPackSuffix = parts.length >= 2 && /^(?:3|12|21)$/.test(lastPart) && !low.startsWith('mix-');
            const flavor =
                KNOWN_SUBSCRIPTION_FLAVORS.find((k) => low.includes(k)) ||
                (isBoostupPackSuffix ? parts.slice(0, -1).join('-').toLowerCase() : null);
            if (flavor && qty * pack > 0) {
                req[flavor] = (req[flavor] || 0) + qty * pack;
            }
        }
    }
    return req;
}

/** Guard pro přerušení/obnovení — vratné akce (jen nezrušené + napojené na platby). */
export function checkPauseResume(sub: SubscriptionLike): GuardResult {
    if (sub.status === 'cancelled') return { ok: false, error: 'Předplatné je již zrušené.', status: 400 };
    if (!sub.stripe_subscription_id) return { ok: false, error: 'Předplatné nemá napojení na platby.', status: 400 };
    return { ok: true };
}


export interface RenewalStockMovement { sku: string; amount: number; note: string; }
export interface RenewalOrder {
    id: string;
    date: string;
    customer: { name: string | null; email: string | null };
    delivery_info: any;
    items: any[];
    total: number;
    status: string;
    is_subscription_order: boolean;
}
export interface RenewalPlan { stockMovements: RenewalStockMovement[]; order: RenewalOrder; }

/**
 * Sestaví plán obnovy předplatného (skladové pohyby + objednávku) jako čistá data.
 * Bez side-efektů — volající pak provede rpc/insert. `nowIso` a `orderNumber`
 * se injektují kvůli testovatelnosti.
 */
export function buildRenewalPlan(
    sub: any,
    invoice: { id?: string | null; amount_paid?: number | null } | null,
    nowIso: string,
    orderNumber: string,
): RenewalPlan {
    const items: any[] = Array.isArray(sub?.items) ? sub.items : [];
    const required = computeRequiredStock(items);
    const stockMovements: RenewalStockMovement[] = Object.keys(required)
        .filter((f) => required[f] > 0)
        .map((f) => ({ sku: f, amount: required[f], note: `Předplatné – obnova ${invoice?.id}` }));
    const total = typeof invoice?.amount_paid === 'number' ? invoice.amount_paid / 100 : Number(sub?.shipping_price || 0);
    const di: any = sub?.delivery_info || {};
    const order: RenewalOrder = {
        id: orderNumber,
        date: nowIso,
        customer: { name: `${di.firstName || ''} ${di.lastName || ''}`.trim() || (sub?.email ?? null), email: sub?.email ?? null },
        delivery_info: di,
        items,
        total,
        status: 'paid',
        is_subscription_order: true,
    };
    return { stockMovements, order };
}


// ---------------------------------------------------------------------------
// Akce nad předplatným s INJEKTOVANÝMI klienty (Stripe/Supabase jako parametr)
// — umožňuje skutečné integrační testy s falešnými klienty.
// ---------------------------------------------------------------------------

/** customer.subscription.updated → zapíše stav + období do DB. Vrací zapsaný objekt. */
export async function applySubscriptionStatusEvent(supabase: any, sub: any, nowIso: string): Promise<Record<string, any>> {
    const update = {
        status: mapStripeStatus(sub?.status, !!sub?.pause_collection),
        cancel_at_period_end: !!sub?.cancel_at_period_end,
        current_period_end: sub?.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null,
        updated_at: nowIso,
    };
    await supabase.from('subscriptions').update(update).eq('stripe_subscription_id', sub?.id);
    return update;
}

/** customer.subscription.paused → status=paused. */
export async function applySubscriptionPaused(supabase: any, subId: string, nowIso: string): Promise<Record<string, any>> {
    const update = { status: 'paused', updated_at: nowIso };
    await supabase.from('subscriptions').update(update).eq('stripe_subscription_id', subId);
    return update;
}

/** customer.subscription.deleted → status=cancelled + cancelled_at. */
export async function applySubscriptionDeleted(supabase: any, subId: string, nowIso: string): Promise<Record<string, any>> {
    const update = { status: 'cancelled', cancelled_at: nowIso, updated_at: nowIso };
    await supabase.from('subscriptions').update(update).eq('stripe_subscription_id', subId);
    return update;
}

/** Přerušení/obnovení: zavolá Stripe (pause_collection) + zapíše stav do DB. Vrací {status, body}. */
export async function performPauseResume(stripe: any, admin: any, sub: any, action: 'pause' | 'resume', nowIso: string): Promise<{ status: number; body: any }> {
    const guard = checkPauseResume(sub);
    if (!guard.ok) return { status: guard.status || 400, body: { error: guard.error } };
    if (action === 'pause') {
        await stripe.subscriptions.update(sub.stripe_subscription_id, { pause_collection: { behavior: 'void' } });
        await admin.from('subscriptions').update({ status: 'paused', updated_at: nowIso }).eq('id', sub.id);
        return { status: 200, body: { ok: true, message: 'Předplatné bylo přerušeno — opakované platby jsou pozastaveny.' } };
    }
    await stripe.subscriptions.update(sub.stripe_subscription_id, { pause_collection: '' });
    await admin.from('subscriptions').update({ status: 'active', updated_at: nowIso }).eq('id', sub.id);
    return { status: 200, body: { ok: true, message: 'Předplatné bylo obnoveno.' } };
}


export interface RenewalDeps { supabase: any; stripe: any; }
export interface RenewalResult {
    outcome: 'processed' | 'not_found' | 'duplicate';
    order?: RenewalOrder;
    orderInserted?: boolean;
    stockMovements?: RenewalStockMovement[];
    periodEndIso?: string | null;
}

/**
 * Exekuce obnovy předplatného s injektovanými klienty: fetch → idempotence →
 * odečet skladu (rpc) → objednávka → update předplatného. Vrací výsledek.
 * (Štítek Zásilkovny řeší volající — je to side-effect specifický pro webhook.)
 */
export async function executeRenewal(
    deps: RenewalDeps,
    subId: string,
    invoice: { id?: string | null; amount_paid?: number | null },
    nowIso: string,
    orderNumber: string,
): Promise<RenewalResult> {
    const { supabase, stripe } = deps;
    const { data: sub } = await supabase.from('subscriptions').select('*').eq('stripe_subscription_id', subId).maybeSingle();
    if (!sub) return { outcome: 'not_found' };

    // Levná časná pojistka: pokud už je faktura zaznamenaná na předplatném (last_invoice_id),
    // je hotovo — nezapisujeme ani dedup marker.
    if (isRenewalProcessed(sub.last_invoice_id, invoice.id)) return { outcome: 'duplicate' };

    // Atomická pojistka proti dvojímu zpracování stejné faktury (Stripe pošle invoice.paid
    // i invoice.payment_succeeded současně, dřív než se stihne zapsat last_invoice_id).
    // Unikátní PK na invoice_id → druhý zápis selže (23505 = duplicita).
    // Když tabulka ještě není / jiná chyba: nepovažovat za duplicitu, pokračovat best-effort.
    if (invoice.id) {
        const { error: lockErr } = await supabase
            .from('subscription_renewals')
            .insert({ invoice_id: invoice.id, subscription_id: subId });
        if (lockErr) {
            if ((lockErr as any).code === '23505') return { outcome: 'duplicate' };
            console.error('[renewal] dedup insert failed (pokračuji best-effort):', lockErr.message);
        }
    }

    let periodEndIso: string | null = null;
    try {
        const s = await stripe.subscriptions.retrieve(subId);
        periodEndIso = s?.current_period_end ? new Date(s.current_period_end * 1000).toISOString() : null;
    } catch { /* osvěžení období best-effort */ }

    const { stockMovements, order } = buildRenewalPlan(sub, invoice, nowIso, orderNumber);

    for (const sm of stockMovements) {
        const { error } = await supabase.rpc('handle_stock_movement', { p_sku: sm.sku, p_type: 'sale', p_amount: -sm.amount, p_note: sm.note });
        if (error) console.error(`[renewal] stock movement failed for ${sm.sku}:`, error.message);
    }

    // DB má ploché sloupce (customer_email/customer_name/created_at) — objekt `order`
    // (customer{}, date) je jen interní tvar pro webhook (Packeta). Mapuj na sloupce.
    const orderRow = {
        id: order.id,
        customer_email: (order as any).customer?.email ?? null,
        customer_name: (order as any).customer?.name ?? null,
        total: order.total,
        status: order.status,
        items: order.items,
        delivery_info: order.delivery_info,
        is_subscription_order: true,
    };
    const { error: orderErr } = await supabase.from('orders').insert(orderRow);
    if (orderErr) console.error('[renewal] order insert failed:', orderErr.message);

    await supabase.from('subscriptions').update({
        last_invoice_id: invoice.id,
        current_period_end: periodEndIso,
        updated_at: nowIso,
    }).eq('stripe_subscription_id', subId);

    return { outcome: 'processed', order, orderInserted: !orderErr, stockMovements, periodEndIso };
}


/** Sestaví řádek předplatného pro upsert z Stripe subscription + původní objednávky (čistá funkce). */
export function buildSubscriptionRecord(stripeSub: any, order: any, nowIso: string): Record<string, any> {
    const firstItem = stripeSub?.items?.data?.[0];
    const intervalCount = firstItem?.price?.recurring?.interval_count || 1;
    const periodEnd = stripeSub?.current_period_end ? new Date(stripeSub.current_period_end * 1000) : null;
    const items: any[] = Array.isArray(order?.items) ? order.items : [];
    const itemsTotal = items.reduce((a, it) => a + (Number(it.price) * Number(it.quantity)), 0);
    const shippingPrice = order ? Math.max(0, Number(order.total) - itemsTotal) : null;
    return {
        stripe_subscription_id: stripeSub?.id,
        stripe_customer_id: typeof stripeSub?.customer === 'string' ? stripeSub.customer : stripeSub?.customer?.id,
        email: order?.customer_email || (typeof stripeSub?.customer === 'object' ? stripeSub?.customer?.email : null) || null,
        user_id: order?.user_id ?? null,
        status: mapStripeStatus(stripeSub?.status, !!stripeSub?.pause_collection),
        interval: mapInterval(intervalCount),
        product_handle: items[0]?.sku || items[0]?.name || 'subscription',
        quantity: items[0]?.quantity || 1,
        shipping_method: order?.delivery_info?.deliveryMethod || null,
        shipping_price: shippingPrice,
        shipping_currency: 'CZK',
        delivery_info: order?.delivery_info || null,
        items: Array.isArray(order?.items) ? order.items : null,
        current_period_end: periodEnd ? periodEnd.toISOString() : null,
        next_delivery_date: periodEnd ? periodEnd.toISOString().slice(0, 10) : null,
        cancel_at_period_end: !!stripeSub?.cancel_at_period_end,
        updated_at: nowIso,
    };
}

/** Zrušení ke konci období (owner endpoint). */
export async function performCancel(stripe: any, admin: any, sub: any, nowIso: string): Promise<{ status: number; body: any }> {
    await stripe.subscriptions.update(sub.stripe_subscription_id, { cancel_at_period_end: true });
    await admin.from('subscriptions').update({ cancel_at_period_end: true, updated_at: nowIso }).eq('id', sub.id);
    return { status: 200, body: { ok: true, message: 'Předplatné bude zrušeno ke konci aktuálního období.' } };
}

/** Změna data odeslání: pravidla + posun trial_end ve Stripu + zápis. */
export async function performChangeDate(stripe: any, admin: any, sub: any, newDate: string, nowIso: string, now: number = Date.now()): Promise<{ status: number; body: any }> {
    const guard = checkDateChange(sub, newDate, now);
    if (!guard.ok) return { status: guard.status || 400, body: { error: guard.error } };
    const anchor = Math.floor(new Date(newDate + 'T00:00:00').getTime() / 1000);
    await stripe.subscriptions.update(sub.stripe_subscription_id, { trial_end: anchor, proration_behavior: 'none' });
    await admin.from('subscriptions').update({
        next_delivery_date: newDate,
        uses_global_date: false,
        last_date_change_at: nowIso,
        updated_at: nowIso,
    }).eq('id', sub.id);
    return { status: 200, body: { ok: true, message: 'Datum odeslání i platby bylo přesunuto.' } };
}

export interface ShippingChangeDeps {
    stripe: any;
    admin: any;
    resolveShippingCountry: (arg: any) => any;
    shippingForMethod: (cfg: any, method: string, bottles: number, subtotalCur: number, free: boolean) => number;
    convertToCurrency: (amount: number, cfg: any) => number;
}

/** Změna dopravy: pravidla + přepočet ceny + úprava/přidání/odebrání položky „Doprava" ve Stripu + zápis. */
export async function performChangeShipping(deps: ShippingChangeDeps, sub: any, method: string, nowIso: string, now: number = Date.now()): Promise<{ status: number; body: any }> {
    const { stripe, admin, resolveShippingCountry, shippingForMethod, convertToCurrency } = deps;
    const guard = checkShippingChange(sub, method, now);
    if (!guard.ok) return { status: guard.status || 400, body: { error: guard.error } };
    const cfg: any = await resolveShippingCountry({ delivery_info: sub.delivery_info });
    const items: any[] = Array.isArray(sub.items) ? sub.items : [];
    const bottles = totalBottles(items);
    const subtotalCzk = items.reduce((a: number, it: any) => a + Number(it.price) * Number(it.quantity), 0);
    const subtotalCur = convertToCurrency(subtotalCzk, cfg);
    const tiers = cfg?.methods ? cfg.methods[method] : undefined;
    if (!Array.isArray(tiers) || tiers.length === 0) {
        return { status: 400, body: { error: 'Tento způsob dopravy není pro danou zemi dostupný.' } };
    }
    const shipCur = shippingForMethod(cfg, method, bottles, subtotalCur, false);
    const currency = cfg?.stripeCurrency || 'czk';
    const intervalCount = sub.interval === 'bimonthly' ? 2 : 1;

    const full = await stripe.subscriptions.retrieve(sub.stripe_subscription_id, { expand: ['items.data.price.product'] });
    const shipItem = full.items.data.find((it: any) => {
        const prod: any = it?.price?.product;
        return prod && typeof prod === 'object' && prod.name === 'Doprava';
    });

    if (shipCur > 0) {
        const priceData: any = { currency, product_data: { name: 'Doprava' }, unit_amount: Math.round(shipCur * 100), recurring: { interval: 'month', interval_count: intervalCount } };
        if (shipItem) {
            await stripe.subscriptions.update(sub.stripe_subscription_id, { items: [{ id: shipItem.id, price_data: priceData }], proration_behavior: 'none' });
        } else {
            await stripe.subscriptions.update(sub.stripe_subscription_id, { items: [{ price_data: priceData }], proration_behavior: 'none' });
        }
    } else if (shipItem) {
        await stripe.subscriptions.update(sub.stripe_subscription_id, { items: [{ id: shipItem.id, deleted: true }], proration_behavior: 'none' });
    }

    await admin.from('subscriptions').update({
        shipping_method: method,
        shipping_price: shipCur,
        shipping_currency: currency,
        last_shipping_change_at: nowIso,
        updated_at: nowIso,
    }).eq('id', sub.id);
    return { status: 200, body: { ok: true, message: 'Způsob dopravy byl změněn.' } };
}
