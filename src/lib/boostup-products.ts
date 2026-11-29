export type BoostupFlavorId = "ginger" | "apple" | "currant" | "berry" | (string & {});

export interface BoostupFlavorLabel {
  variant?: string;
  ingredients?: string;
  energyKjKcal?: string;
  carbs?: string;
  sugars?: string;
}

export interface BoostupFlavor {
  id: BoostupFlavorId;
  name: string;
  subtitleCz: string;
  notes: string;
  description: string;
  image: string;
  theme: { bg: string; fg: string; accent: string };
  label?: BoostupFlavorLabel;
}

export const BOOSTUP_THEME_PRESETS = [
  {
    id: "lime",
    label: "Lime Twist",
    theme: { bg: "#DEE16B", fg: "#1F3516", accent: "#3A572C" },
  },
  {
    id: "ember",
    label: "Ember Spice",
    theme: { bg: "#D56737", fg: "#FFF9DC", accent: "#DEE16B" },
  },
  {
    id: "wine",
    label: "Wine Pop",
    theme: { bg: "#74172D", fg: "#F8BEB1", accent: "#F8BEB1" },
  },
  {
    id: "blush",
    label: "Berry Blush",
    theme: { bg: "#F8BEB1", fg: "#74172D", accent: "#74172D" },
  },
  {
    id: "forest",
    label: "Forest Classic",
    theme: { bg: "#3A572C", fg: "#FFF9DC", accent: "#DEE16B" },
  },
] as const;

export const BOOSTUP_FLAVORS_SETTING_KEY = "boostup_flavors_catalog";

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
    theme: { bg: "var(--bu-wine)", fg: "var(--bu-blush)", accent: "var(--bu-blush)" },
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

export function slugifyFlavorId(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-(?:3|12|21)$/, "")
    .slice(0, 32);
}

export function parseStoredFlavors(raw: unknown): BoostupFlavor[] | null {
  try {
    const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const valid = parsed.filter(
      (item): item is BoostupFlavor =>
        Boolean(
          item &&
            typeof item === "object" &&
            typeof item.id === "string" &&
            item.id.trim().length > 0 &&
            typeof item.name === "string" &&
            item.name.trim().length > 0
        )
    );
    if (valid.length === 0) return null;
    return valid.map((f) => ({
      id: f.id.trim(),
      name: f.name.trim(),
      subtitleCz: typeof f.subtitleCz === "string" ? f.subtitleCz : "",
      notes: typeof f.notes === "string" ? f.notes : f.subtitleCz || "",
      description: typeof f.description === "string" ? f.description : "",
      image: typeof f.image === "string" && f.image.trim() ? f.image.trim() : "/boostup/bottle-ginger-v2.webp",
      theme: {
        bg: f.theme?.bg || "#3A572C",
        fg: f.theme?.fg || "#FFF9DC",
        accent: f.theme?.accent || "#DEE16B",
      },
      label: f.label,
    }));
  } catch {
    return null;
  }
}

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

export function getBoostupFlavor(id: string, list: BoostupFlavor[] = BOOSTUP_FLAVORS): BoostupFlavor | undefined {
  return list.find((f) => f.id === id) ?? BOOSTUP_FLAVORS.find((f) => f.id === id);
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
