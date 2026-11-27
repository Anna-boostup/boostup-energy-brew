import { describe, expect, it } from "vitest";
import { hasFreeShipping, remainingForFreeShipping } from "./shipping";

describe("free shipping", () => {
  it("is free from 1500 Kč", () => expect(hasFreeShipping(1500, ["p3"])).toBe(true));
  it("is not free below 1500 Kč without the 21 pack", () => expect(hasFreeShipping(1499, ["p12"])).toBe(false));
  it("is free with the 21× pack", () => expect(hasFreeShipping(1399, ["p21"])).toBe(true));
  it("counts what is missing", () => expect(remainingForFreeShipping(849)).toBe(651));
});
