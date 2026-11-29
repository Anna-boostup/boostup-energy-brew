import { describe, expect, it } from "vitest";
import {
  BOOSTUP_FLAVORS,
  getBoostupFlavor,
  parseStoredFlavors,
  slugifyFlavorId,
  type BoostupFlavor,
} from "@/lib/boostup-products";
import { resolveFlavorLabel } from "@/lib/boostup-label";
import { computeRequiredStock } from "../../api/_lib/subscriptionRules";

describe("Dynamic CRM flavor catalog helpers & stock deduction", () => {
  it("slugifies Czech flavor names cleanly into valid SKU prefixes", () => {
    expect(slugifyFlavorId("Černý Rybíz & Máta")).toBe("cerny-rybiz-mata");
    expect(slugifyFlavorId("Mango Vibe 12")).toBe("mango-vibe");
  });

  it("parses custom CRM flavors stored in app_settings and resolves custom nutrition labels", () => {
    const custom: BoostupFlavor[] = [
      ...BOOSTUP_FLAVORS,
      {
        id: "mango-vibe",
        name: "Mango Vibe",
        subtitleCz: "Jablko + mango",
        notes: "Mango",
        description: "Exotické mango.",
        image: "https://example.com/mango.webp",
        theme: { bg: "#D56737", fg: "#FFF9DC", accent: "#DEE16B" },
        label: {
          variant: "Jablko + mango",
          ingredients: "voda, mangový koncentrát, kofein.",
          energyKjKcal: "120 kJ / 28 kcal",
          carbs: "7,2 g",
          sugars: "6,4 g",
        },
      },
    ];

    const parsed = parseStoredFlavors(JSON.stringify(custom));
    expect(parsed).toHaveLength(5);
    const mango = getBoostupFlavor("mango-vibe", parsed!);
    expect(mango?.name).toBe("Mango Vibe");

    const label = resolveFlavorLabel(mango);
    expect(label?.ingredients).toContain("mangový koncentrát");
    expect(label?.nutrition[0]).toEqual(["Energie", "120 kJ / 28 kcal"]);
  });

  it("deducts bottle stock properly for newly added CRM flavors in single packs and mixes", () => {
    const req = computeRequiredStock([
      { sku: "mango-vibe-12", quantity: 2 },
      { sku: "mix-3", quantity: 1, mixConfiguration: { "mango-vibe": 2, ginger: 1 } },
    ]);
    expect(req["mango-vibe"]).toBe(26);
    expect(req["ginger"]).toBe(1);
  });
});
