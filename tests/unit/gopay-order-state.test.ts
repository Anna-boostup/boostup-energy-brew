// @vitest-environment node

import { describe, expect, it, vi } from 'vitest';
import {
  bottlesPerFlavor,
  cancelUnpaidGoPayOrder,
  classifyGoPayPayment,
  packsPerSize,
  refundPaymentForCancelledOrder,
} from '../../api/_lib/gopay-order-state';

type Row = Record<string, any>;

function fakeSupabase(order: Row | null, opts: { inventory?: string[]; rules?: Row[] } = {}) {
  const state = { order: order ? { ...order } : null, updates: [] as Row[], rpc: [] as Array<[string, Row]>, inserts: [] as Row[] };
  const client = {
    state,
    from: vi.fn((table: string) => {
      if (table === 'orders') {
        return {
          select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: state.order, error: null }) }) }),
          update: (payload: Row) => {
            const filters: Array<[string, unknown]> = [];
            const chain: any = {
              eq: (col: string, val: unknown) => { filters.push([col, val]); return chain; },
              select: () => chain,
              maybeSingle: async () => {
                const ok = state.order && filters.every(([c, v]) => state.order![c === 'id' ? 'id' : c] === v || (c === 'id'));
                if (!ok) return { data: null, error: null };
                state.updates.push(payload);
                Object.assign(state.order!, payload);
                return { data: { id: state.order!.id }, error: null };
              },
              then: (resolve: (v: unknown) => unknown) => { state.updates.push(payload); Object.assign(state.order!, payload); return Promise.resolve({ error: null }).then(resolve); },
            };
            return chain;
          },
        };
      }
      if (table === 'inventory') {
        return { select: () => ({ in: async (_c: string, skus: string[]) => ({ data: skus.filter(s => (opts.inventory || []).includes(s)).map(sku => ({ sku })), error: null }) }) };
      }
      if (table === 'packaging_rules') {
        return { select: async () => ({ data: opts.rules || [], error: null }) };
      }
      if (table === 'messages') {
        return { insert: async (row: Row) => { state.inserts.push(row); return { error: null }; } };
      }
      throw new Error(`unexpected table ${table}`);
    }),
    rpc: vi.fn(async (fn: string, args: Row) => { state.rpc.push([fn, args]); return { error: null }; }),
  };
  return client;
}

const pendingOrder = {
  id: 'BUP1',
  status: 'pending',
  delivery_info: { gopayPaymentId: 123, deliveryMethod: 'courier' },
  items: [
    { sku: 'ginger-6', quantity: 2 },
    { sku: 'mix-3', quantity: 1, mixConfiguration: { apple: 2, lemon: 1 } },
  ],
};

describe('classifyGoPayPayment', () => {
  it('rozliší zaplaceno, nezaplaceno a zrušeno', () => {
    expect(classifyGoPayPayment({ state: 'PAID' })).toBe('paid');
    expect(classifyGoPayPayment({ state: 'CREATED' })).toBe('unpaid');
    expect(classifyGoPayPayment({ state: 'PAYMENT_METHOD_CHOSEN', payment_instrument: 'PAYMENT_CARD' })).toBe('unpaid');
    expect(classifyGoPayPayment({ state: 'PAYMENT_METHOD_CHOSEN', payment_instrument: 'BANK_ACCOUNT' })).toBe('processing');
    expect(classifyGoPayPayment({ state: 'CANCELED' })).toBe('cancelled');
    expect(classifyGoPayPayment({ state: 'TIMEOUTED' })).toBe('cancelled');
    expect(classifyGoPayPayment({ state: 'REFUNDED' })).toBe('unknown');
  });
});

describe('počty pro vrácení na sklad', () => {
  it('spočítá lahvičky podle příchutí i mixu a balení podle velikosti', () => {
    expect(bottlesPerFlavor(pendingOrder.items)).toEqual({ ginger: 12, apple: 2, lemon: 1 });
    expect(packsPerSize(pendingOrder.items)).toEqual({ 6: 2, 3: 1 });
  });
});

describe('cancelUnpaidGoPayOrder', () => {
  it('stornuje čekající objednávku a vrátí lahvičky i obaly', async () => {
    const db = fakeSupabase(pendingOrder, {
      inventory: ['ginger', 'apple'],
      rules: [{ pack_size: 6, material_id: 'box6', quantity_required: 1 }],
    });
    const done = await cancelUnpaidGoPayOrder(db, { orderNumber: 'BUP1', paymentId: '123', gopayState: 'TIMEOUTED' });
    expect(done).toBe(true);
    expect(db.state.order!.status).toBe('cancelled');
    expect(db.state.order!.delivery_info.autoCancelReason).toBe('gopay_timeouted');
    expect(db.state.rpc).toEqual([
      ['handle_stock_movement', expect.objectContaining({ p_sku: 'ginger', p_type: 'restock', p_amount: 12 })],
      ['handle_stock_movement', expect.objectContaining({ p_sku: 'apple', p_type: 'restock', p_amount: 2 })],
      ['handle_manufacture_movement', expect.objectContaining({ p_material_id: 'box6', p_type: 'restock', p_amount: 2 })],
    ]);
  });

  it('nesáhne na zaplacenou objednávku ani na objednávku s jinou platbou', async () => {
    const paid = fakeSupabase({ ...pendingOrder, status: 'paid' });
    expect(await cancelUnpaidGoPayOrder(paid, { orderNumber: 'BUP1', paymentId: '123', gopayState: 'CANCELED' })).toBe(false);
    const other = fakeSupabase(pendingOrder);
    expect(await cancelUnpaidGoPayOrder(other, { orderNumber: 'BUP1', paymentId: '999', gopayState: 'CANCELED' })).toBe(false);
    expect(other.state.updates).toHaveLength(0);
    expect(other.state.rpc).toHaveLength(0);
  });

  it('nestornuje platbu, kterou jde ještě zaplatit', async () => {
    const db = fakeSupabase(pendingOrder);
    expect(await cancelUnpaidGoPayOrder(db, { orderNumber: 'BUP1', paymentId: '123', gopayState: 'CREATED' })).toBe(false);
    expect(db.state.updates).toHaveLength(0);
  });

  it('stornuje otevřenou platbu, když ji zákazník nahradil novou objednávkou', async () => {
    const db = fakeSupabase(pendingOrder, { inventory: ['ginger'] });
    expect(await cancelUnpaidGoPayOrder(db, { orderNumber: 'BUP1', paymentId: '123', gopayState: 'CREATED', resubmitted: true })).toBe(true);
    expect(db.state.order!.delivery_info.autoCancelReason).toBe('customer_resubmitted');
    // Zaplacenou ani autorizovanou platbu tak stornovat nejde
    const paid = fakeSupabase(pendingOrder);
    expect(await cancelUnpaidGoPayOrder(paid, { orderNumber: 'BUP1', paymentId: '123', gopayState: 'PAID', resubmitted: true })).toBe(false);
  });
});

describe('refundPaymentForCancelledOrder', () => {
  it('vrátí peníze za zaplacenou stornovanou objednávku a zapíše zprávu do CRM', async () => {
    const db = fakeSupabase({ ...pendingOrder, status: 'cancelled' });
    const refund = vi.fn(async () => undefined);
    const handled = await refundPaymentForCancelledOrder(db, { orderNumber: 'BUP1', paymentId: '123', amountMinor: 22900, currency: 'CZK' }, refund);
    expect(handled).toBe(true);
    expect(refund).toHaveBeenCalledWith('123', 22900);
    expect(db.state.order!.delivery_info.refundedPaymentIds).toEqual(['123']);
    expect(db.state.inserts[0].metadata.type).toBe('payment_refunded_after_cancel');

    // Opakovaná notifikace už peníze nevrací podruhé
    expect(await refundPaymentForCancelledOrder(db, { orderNumber: 'BUP1', paymentId: '123', amountMinor: 22900, currency: 'CZK' }, refund)).toBe(true);
    expect(refund).toHaveBeenCalledTimes(1);
  });

  it('vrátí druhou platbu už zaplacené objednávky, první nechá být', async () => {
    const db = fakeSupabase({ ...pendingOrder, status: 'paid' });
    const refund = vi.fn(async () => undefined);
    expect(await refundPaymentForCancelledOrder(db, { orderNumber: 'BUP1', paymentId: '123', amountMinor: 100, currency: 'CZK' }, refund)).toBe(false);
    expect(await refundPaymentForCancelledOrder(db, { orderNumber: 'BUP1', paymentId: '456', amountMinor: 100, currency: 'CZK' }, refund)).toBe(true);
    expect(refund).toHaveBeenCalledOnce();
    expect(refund).toHaveBeenCalledWith('456', 100);
    expect(db.state.inserts[0].metadata.type).toBe('duplicate_payment_refunded');
  });

  it('čekající objednávku nechá na běžné zpracování', async () => {
    const db = fakeSupabase(pendingOrder);
    const refund = vi.fn();
    expect(await refundPaymentForCancelledOrder(db, { orderNumber: 'BUP1', paymentId: '123', amountMinor: 1, currency: 'CZK' }, refund)).toBe(false);
    expect(refund).not.toHaveBeenCalled();
  });
});
