import { describe, it, expect } from "vitest";
import { parseUtmParams, isLocalAnalyticsHost } from "../../src/lib/utm";

describe("UTM attribution helpers", () => {
    it("extracts standard UTM parameters and trims whitespace", () => {
        const parsed = parseUtmParams(
            "?utm_source=instagram&utm_medium=cpc&utm_campaign=vanoce_2026&fbclid=abc123"
        );
        expect(parsed).toEqual({
            utm_source: "instagram",
            utm_medium: "cpc",
            utm_campaign: "vanoce_2026",
        });
    });

    it("returns null when no UTM parameters are present", () => {
        expect(parseUtmParams("")).toBeNull();
        expect(parseUtmParams("?orderNumber=BUP123")).toBeNull();
    });

    it("detects localhost hosts accurately", () => {
        expect(isLocalAnalyticsHost("localhost")).toBe(true);
        expect(isLocalAnalyticsHost("127.0.0.1")).toBe(true);
        expect(isLocalAnalyticsHost("www.drinkboostup.cz")).toBe(false);
    });
});
