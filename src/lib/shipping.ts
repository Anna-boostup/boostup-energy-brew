import { PACKS } from "./products";

/** Free shipping threshold from the shop's terms (obchodní podmínky, čl. 5). */
export const FREE_SHIPPING_FROM = 1500;

export function hasFreeShipping(total: number, packIds: string[]) {
  return total >= FREE_SHIPPING_FROM || packIds.some((id) => PACKS.find((p) => p.id === id)?.freeShipping);
}

export function remainingForFreeShipping(total: number) {
  return Math.max(0, FREE_SHIPPING_FROM - total);
}
