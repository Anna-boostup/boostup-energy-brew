import { describe, expect, it } from "vitest";
import {
    DEFAULT_INVOICE_TEMPLATE,
    SAMPLE_INVOICE_HTML_TEMPLATE,
    buildOrderInvoiceLines,
    parseInvoiceTemplate,
    renderCustomInvoiceHtml,
} from "../../src/config/invoice-template";
import { buildInvoicePdf, normalizePdfText } from "../../api/_lib/invoicePdf";
import type { Order } from "../../src/context/InventoryContext";

describe("invoice-template & PDF generator", () => {
    const sampleOrder: Order = {
        id: "BUP1795900123",
        date: "2026-11-29T08:00:00.000Z",
        customer: {
            name: "Řehoř Čermák",
            email: "rehor@firma.cz",
        },
        delivery_info: {
            firstName: "Řehoř",
            lastName: "Čermák",
            phone: "+420 777 888 999",
            street: "Žižkova třída",
            houseNumber: "158/4",
            city: "Ústí nad Orlicí",
            zip: "562 01",
            deliveryMethod: "courier",
            paymentMethod: "transfer_manual",
            isCompany: true,
            billingSameAsDelivery: true,
            companyName: 'Česká Řemeslná s.r.o. <script>alert("xss")</script>',
            ico: "24045560",
            dic: "CZ24045560",
        },
        items: [
            { sku: "lemon-21", name: "Lemon Blast 21 ks", quantity: 2, price: 1290 },
        ],
        total: 2669,
        status: "paid",
    };

    it("provides valid BoostUp Supplements defaults and clamps dueDays", () => {
        const parsed = parseInvoiceTemplate({ dueDays: 500, accentColor: "not-a-color" });
        expect(parsed.issuerName).toBe("BoostUp Supplements s.r.o.");
        expect(parsed.ico).toBe("24045560");
        expect(parsed.iban).toBe("CZ4755000000006654376004");
        expect(parsed.dueDays).toBe(90);
        expect(parsed.accentColor).toBe(DEFAULT_INVOICE_TEMPLATE.accentColor);
    });

    it("adds shipping line automatically when order total exceeds items sum", () => {
        const lines = buildOrderInvoiceLines(sampleOrder);
        expect(lines).toHaveLength(2);
        expect(lines[1].name).toBe("Doprava a balné");
        expect(lines[1].lineTotal).toBe(89);
    });

    it("interpolates custom HTML placeholders and escapes untrusted order values", () => {
        const rendered = renderCustomInvoiceHtml(
            SAMPLE_INVOICE_HTML_TEMPLATE,
            sampleOrder,
            DEFAULT_INVOICE_TEMPLATE
        );
        expect(rendered).toContain("BUP1795900123");
        expect(rendered).toContain("Lemon Blast 21 ks");
        expect(rendered).toContain("Doprava a balné");
        expect(rendered).not.toContain("<script>");
        expect(rendered).toContain("&lt;script&gt;");
    });

    it("keeps Czech diacritics and replaces unsupported characters without crashing", async () => {
        expect(normalizePdfText("Řehoř\u00a0Čermák — Žižkova ůň ďábel")).toBe(
            "Řehoř Čermák — Žižkova ůň ďábel"
        );
        expect(normalizePdfText("R\u030Cehor\u030C")).toBe("Řehoř");
        expect(normalizePdfText("Nguyễn 🍋 京")).toBe("Nguyen");
        const pdfBytes = await buildInvoicePdf(sampleOrder, DEFAULT_INVOICE_TEMPLATE);
        expect(pdfBytes.byteLength).toBeGreaterThan(500);
        const header = new TextDecoder().decode(pdfBytes.slice(0, 5));
        expect(header).toBe("%PDF-");
    });
});
