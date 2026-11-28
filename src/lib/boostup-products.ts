export type BoostupFlavorId = "ginger" | "apple" | "currant" | "berry";

export interface BoostupFlavor {
  id: BoostupFlavorId;
  name: string;
  subtitleCz: string;
  notes: string;
  description: string;
  image: string;
  theme: { bg: string; fg: string; accent: string };
}

export const BOOSTUP_FLAVORS: BoostupFlavor[] = [
  {
    id: "ginger",
    name: "Ginger Twist",
    subtitleCz: "Jablko + zázvor",
    notes: "Zázvor",
    description: "Svěží, lehce pikantní profil se zázvorem.",
    image: "/boostup/bottle-ginger-v2.webp",
    theme: { bg: "var(--bu-lime)", fg: "var(--bu-forest-deep)", accent: "var(--bu-forest)" },
  },
  {
    id: "apple",
    name: "Apple Spice",
    subtitleCz: "Jablko + skořice",
    notes: "Jablko & skořice",
    description: "Jemné jablko a hřejivá skořice.",
    image: "/boostup/bottle-apple-v2.webp",
    theme: { bg: "var(--bu-ember)", fg: "var(--bu-cream)", accent: "var(--bu-lime)" },
  },
  {
    id: "currant",
    name: "Currant Pop",
    subtitleCz: "Černý rybíz",
    notes: "Černý rybíz",
    description: "Tmavý, výrazný rybíz s plnou chutí.",
    image: "/boostup/bottle-currant-v2.webp",
    theme: { bg: "var(--bu-wine)", fg: "var(--bu-blush)", accent: "var(--bu-ember)" },
  },
  {
    id: "berry",
    name: "Berry Riot",
    subtitleCz: "Malina",
    notes: "Lesní plody",
    description: "Šťavnaté bobulové ovoce.",
    image: "/boostup/bottle-berry-v2.webp",
    theme: { bg: "var(--bu-blush)", fg: "var(--bu-wine)", accent: "var(--bu-wine)" },
  },
];

export interface BoostupPack {
  id: "p3" | "p12" | "p21";
  count: 3 | 12 | 21;
  name: string;
  defaultPrice: number;
  freeShipping?: boolean;
}

export const BOOSTUP_PACKS: BoostupPack[] = [
  { id: "p3", count: 3, name: "First Sip", defaultPrice: 229 },
  { id: "p12", count: 12, name: "Daily Drive", defaultPrice: 849 },
  { id: "p21", count: 21, name: "Full Power", defaultPrice: 1399, freeShipping: true },
];

export const BOOSTUP_SUBSCRIPTION_DISCOUNT = 0.1;
export const BOOSTUP_FREE_SHIPPING_FROM = 1500;

export function getPackBasePrice(
  pack: BoostupPack,
  cmsPricing?: { pack3?: number; pack12?: number; pack21?: number }
): number {
  const key = `pack${pack.count}` as "pack3" | "pack12" | "pack21";
  return cmsPricing?.[key] ?? pack.defaultPrice;
}

export function unitPrice(basePrice: number, subscription: boolean): number {
  return Math.round(basePrice * (subscription ? 1 - BOOSTUP_SUBSCRIPTION_DISCOUNT : 1));
}

export function formatCzk(value: number): string {
  return new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 2 }).format(value) + " Kč";
}

export const DEFAULT_BOOSTUP_FLAVOR = BOOSTUP_FLAVORS[0];

export function getBoostupFlavor(id: string): BoostupFlavor | undefined {
  return BOOSTUP_FLAVORS.find((f) => f.id === id);
}

export function hasBoostupFreeShipping(total: number, packCounts: number[]): boolean {
  return total >= BOOSTUP_FREE_SHIPPING_FROM || packCounts.includes(21);
}

export function remainingForBoostupFreeShipping(total: number): number {
  return Math.max(0, BOOSTUP_FREE_SHIPPING_FROM - total);
}

export const BOOSTUP_GALLERY_PHOTOS = [
  "/boostup/gallery/boostup-photo-01.webp",
  "/boostup/gallery/boostup-photo-02.webp",
  "/boostup/gallery/boostup-photo-03.webp",
  "/boostup/gallery/boostup-photo-04.webp",
  "/boostup/gallery/boostup-photo-06.webp",
  "/boostup/gallery/boostup-photo-07.webp",
  "/boostup/gallery/boostup-photo-08.webp",
  "/boostup/gallery/boostup-photo-09.webp",
  "/boostup/gallery/boostup-photo-10.webp",
  "/boostup/gallery/boostup-photo-11.webp",
  "/boostup/gallery/boostup-photo-12.webp",
  "/boostup/gallery/boostup-photo-13.webp",
  "/boostup/gallery/boostup-photo-14.webp",
];
