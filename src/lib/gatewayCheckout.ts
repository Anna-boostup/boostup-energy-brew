import type { CartItem } from '@/context/CartContext';
import type { Order } from '@/context/InventoryContext';

/**
 * Košík, se kterým zákazník odešel na platební bránu. Pokladna košík před
 * přesměrováním vyprázdní; když se zákazník vrátí bez zaplacení, obnovíme ho.
 */
export interface GatewayCheckoutSnapshot {
  orderNumber: string;
  provider: 'gopay' | 'stripe';
  paymentId?: string;
  items: CartItem[];
  /** Původní objednávka a otisk pokladny: nezměněnou objednávku pak zaplatíme znovu pod stejným číslem. */
  order?: Order;
  signature?: string;
  savedAt: number;
}

export type GoPayReturnResult = 'paid' | 'processing' | 'unpaid' | 'cancelled' | 'unknown';

const STORAGE_KEY = 'boostup_gateway_checkout';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function saveGatewayCheckout(snapshot: Omit<GatewayCheckoutSnapshot, 'savedAt'>) {
  if (snapshot.items.length === 0) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...snapshot, savedAt: Date.now() }));
  } catch {
    // Plné nebo zakázané úložiště: obnova košíku je jen pohodlí navíc
  }
}

export function loadGatewayCheckout(): GatewayCheckoutSnapshot | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GatewayCheckoutSnapshot;
    if (!parsed?.orderNumber || !Array.isArray(parsed.items) || Date.now() - parsed.savedAt > MAX_AGE_MS) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearGatewayCheckout() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignorovat
  }
}

export async function fetchGoPayReturnStatus(
  orderNumber: string,
  paymentId: string,
): Promise<{ result: GoPayReturnResult; gwUrl?: string }> {
  try {
    const params = new URLSearchParams({ orderNumber, id: paymentId });
    const res = await fetch(`/api/gopay-payment-status?${params.toString()}`, { cache: 'no-store' });
    const data = await res.json();
    const allowed: GoPayReturnResult[] = ['paid', 'processing', 'unpaid', 'cancelled', 'unknown'];
    const result = allowed.includes(data?.result) ? data.result : 'unknown';
    const gwUrl = typeof data?.gwUrl === 'string' && /^https:\/\/[^/]*gopay\.(com|cz)\//.test(data.gwUrl)
      ? data.gwUrl
      : undefined;
    return { result, gwUrl };
  } catch {
    return { result: 'unknown' };
  }
}

/** Zákazník původní nezaplacenou objednávku nahradil novou: tu starou stornovat. */
export async function abandonGatewayOrder(orderNumber: string, paymentId: string): Promise<void> {
  try {
    await fetch('/api/gopay-payment-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderNumber, id: paymentId, action: 'abandon' }),
      keepalive: true,
    });
  } catch {
    // Nevadí: původní objednávka se stornuje sama, až GoPay platba vyprší
  }
}
