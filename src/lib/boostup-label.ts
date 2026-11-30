import type { BoostupFlavor, BoostupFlavorId } from "./boostup-products";

export const LABEL_COMMON = {
  category: "Tekutý doplněk stravy se sladidlem, s kofeinem.",
  dose: "Doporučená denní dávka: 1 shot (60 ml).",
  caffeine: "Obsahuje kofein – není vhodné pro děti a těhotné ženy (180 mg v doporučené denní dávce).",
  warning:
    "Nepřekračujte doporučené denní dávkování. Doplněk stravy není náhradou pestré a vyvážené stravy. Uchovávejte mimo dosah dětí.",
  claims: [
    "Vitamin C přispívá k normální funkci imunitního systému.",
    "Vitamin B1, B2, B3, B5, B6, B12 a vitamin C přispívají k normálnímu energetickému metabolismu.",
    "Vitamin B2, B3, B5, B6, B9, B12 a vitamin C přispívají ke snížení míry únavy a vyčerpání.",
  ],
};

const BASE =
  "xylitol, taurin, N-acetyl-L-tyrosin, vitamin C, Lion’s Mane, cholin L-bitartrát, magnesium bisglycinát, bezvodý kofein, L-theanin, koenzym Q10, Cordyceps, sůl, extrakt z Rhodiola rosea, vitaminy skupiny B";

const nutrition = (kj: string, carbs: string, sugars: string) => [
  ["Energie", kj],
  ["Tuky", "0 g"],
  ["z toho nasycené mastné kyseliny", "0,0 g"],
  ["Sacharidy", carbs],
  ["z toho cukry", sugars],
  ["z toho polyoly", "0,8 g"],
  ["Bílkoviny", "0 g"],
  ["Sůl", "0,05 g"],
];

export interface FlavorLabel {
  variant: string;
  ingredients: string;
  nutrition: string[][];
}

export const FLAVOR_LABELS: Partial<Record<BoostupFlavorId, FlavorLabel>> = {
  ginger: {
    variant: "Jablko + zázvor",
    ingredients: `voda, jablečný koncentrát, ${BASE}, zázvor lékařský.`,
    nutrition: nutrition("117 kJ / 27 kcal", "7,1 g", "6,3 g"),
  },
  apple: {
    variant: "Jablko + skořice",
    ingredients: `voda, jablečný koncentrát, ${BASE}, skořice.`,
    nutrition: nutrition("117 kJ / 27 kcal", "7,1 g", "6,3 g"),
  },
  currant: {
    variant: "Černý rybíz + jablko",
    ingredients: `voda, jablečný koncentrát, koncentrát z černého rybízu, ${BASE}.`,
    nutrition: nutrition("114 kJ / 27 kcal", "6,9 g", "6,2 g"),
  },
};

export function resolveFlavorLabel(flavor?: BoostupFlavor): FlavorLabel | undefined {
  if (!flavor) return undefined;
  if (flavor.label?.ingredients) {
    return {
      variant: flavor.label.variant || flavor.subtitleCz || flavor.name,
      ingredients: flavor.label.ingredients,
      nutrition: nutrition(
        flavor.label.energyKjKcal || "117 kJ / 27 kcal",
        flavor.label.carbs || "7,1 g",
        flavor.label.sugars || "6,3 g"
      ),
    };
  }
  return FLAVOR_LABELS[flavor.id];
}

export const ACTIVES: [string, string][] = [
  ["Kofein (bezvodý)", "180 mg"],
  ["Taurin", "500 mg"],
  ["N-acetyl-L-tyrosin", "500 mg"],
  ["Lion’s Mane", "250 mg"],
  ["Cholin L-bitartrát", "200 mg"],
  ["L-theanin", "100 mg"],
  ["Cordyceps BIO", "100 mg"],
  ["Koenzym Q10", "40 mg"],
  ["Rhodiola rosea extrakt 10:1", "20 mg"],
];

export const VITAMINS: [string, string, string][] = [
  ["Vitamin B1", "1,4 mg", "130 %"],
  ["Vitamin B2", "1,3 mg", "91 %"],
  ["Niacin (B3)", "4,7 mg NE", "30 %"],
  ["Kyselina pantothenová (B5)", "2,1 mg", "36 %"],
  ["Vitamin B6", "1,5 mg", "107 %"],
  ["Kyselina listová (B9)", "67,6 µg", "34 %"],
  ["Vitamin B12", "2,3 µg", "94 %"],
  ["Vitamin C", "300 mg", "375 %"],
  ["Hořčík", "40 mg", "11 %"],
];
