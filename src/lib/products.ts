import ginger from "@/assets/bottle-ginger-v2.webp.asset.json";
import apple from "@/assets/bottle-apple-v2.webp.asset.json";
import currant from "@/assets/bottle-currant-v2.webp.asset.json";
import berry from "@/assets/bottle-berry-v2.webp.asset.json";

export type FlavorId = "ginger" | "apple" | "currant" | "berry";

export interface Flavor {
  id: FlavorId;
  name: string;
  /** Short working flavour note — to be confirmed by the client */
  notes: string;
  description: string;
  image: string;
  /** CSS var names of brand tokens used for the section theme */
  theme: { bg: string; fg: string; accent: string };
}

// Names come from the product labels. Descriptions are working copy (marked in UI) until confirmed.
export const FLAVORS: Flavor[] = [
  {
    id: "ginger",
    name: "Ginger Twist",
    notes: "Zázvor",
    description: "Svěží, lehce pikantní profil se zázvorem.",
    image: ginger.url,
    theme: { bg: "var(--lime)", fg: "var(--forest-deep)", accent: "var(--forest)" },
  },
  {
    id: "apple",
    name: "Apple Spice",
    notes: "Jablko & skořice",
    description: "Jemné jablko a hřejivá skořice.",
    image: apple.url,
    theme: { bg: "var(--ember)", fg: "var(--cream)", accent: "var(--lime)" },
  },
  {
    id: "currant",
    name: "Currant Pop",
    notes: "Černý rybíz",
    description: "Tmavý, výrazný rybíz s plnou chutí.",
    image: currant.url,
    theme: { bg: "var(--wine)", fg: "var(--blush)", accent: "var(--blush)" },
  },
  {
    id: "berry",
    name: "Berry Riot",
    notes: "Lesní plody",
    description: "Šťavnaté bobulové ovoce.",
    image: berry.url,
    theme: { bg: "var(--blush)", fg: "var(--wine)", accent: "var(--wine)" },
  },
];

export interface Pack {
  id: string;
  count: number;
  /** Pack name shown in the configurator */
  name: string;
  price: number; // CZK, from current e-shop
  freeShipping?: boolean;
}

export const PACKS: Pack[] = [
  { id: "p3", count: 3, name: "First Sip", price: 229 },
  { id: "p12", count: 12, name: "Daily Drive", price: 849 },
  { id: "p21", count: 21, name: "Full Power", price: 1399, freeShipping: true },
];

export const SUBSCRIPTION_DISCOUNT = 0.1;

export function unitPrice(pack: Pack, subscription: boolean) {
  return Math.round(pack.price * (subscription ? 1 - SUBSCRIPTION_DISCOUNT : 1));
}

export function formatCzk(value: number) {
  return new Intl.NumberFormat("cs-CZ", { maximumFractionDigits: 2 }).format(value) + " Kč";
}

export const DEFAULT_FLAVOR = FLAVORS[0] as Flavor;

export function getFlavor(id: FlavorId) {
  return FLAVORS.find((f) => f.id === id)!;
}
