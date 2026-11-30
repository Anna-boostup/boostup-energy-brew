import type { Order } from "@/context/InventoryContext";

export interface InvoiceTemplateConfig {
    issuerName: string;
    ico: string;
    dic: string;
    vatNote: string;
    street: string;
    city: string;
    country: string;
    registryNote: string;
    contactEmail: string;
    bankAccount: string;
    bankName: string;
    iban: string;
    bic: string;
    currency: string;
    dueDays: number;
    title: string;
    accentColor: string;
    logoUrl: string;
    stampUrl: string;
    footerNote: string;
    customHtmlTemplate: string;
}

export const INVOICE_TEMPLATE_SETTINGS_KEY = "invoice_template";

export const DEFAULT_INVOICE_TEMPLATE: InvoiceTemplateConfig = {
    issuerName: "BoostUp Supplements s.r.o.",
    ico: "24045560",
    dic: "",
    vatNote: "Nejsme plátci DPH.",
    street: "Chaloupkova 3002/1a, Královo Pole",
    city: "612 00 Brno",
    country: "Česká republika",
    registryNote:
        "Společnost zapsaná v obchodním rejstříku vedeném u Krajského soudu v Brně, oddíl C, vložka 148762.",
    contactEmail: "fakturace@drinkboostup.cz",
    bankAccount: "6654376004/5500",
    bankName: "Raiffeisenbank",
    iban: "CZ4755000000006654376004",
    bic: "RZBCCZPP",
    currency: "Kč",
    dueDays: 14,
    title: "FAKTURA – DAŇOVÝ DOKLAD",
    accentColor: "#1F3516",
    logoUrl: "/logo-green.png",
    stampUrl: "",
    footerNote: "Děkujeme za vaši objednávku!",
    customHtmlTemplate: "",
};

export function parseInvoiceTemplate(raw: unknown): InvoiceTemplateConfig {
    try {
        const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            return { ...DEFAULT_INVOICE_TEMPLATE };
        }
        const obj = parsed as Partial<InvoiceTemplateConfig>;
        const rawDueDays = Number(obj.dueDays);
        const dueDays = Number.isFinite(rawDueDays)
            ? Math.max(0, Math.min(90, Math.round(rawDueDays)))
            : DEFAULT_INVOICE_TEMPLATE.dueDays;

        return {
            issuerName: typeof obj.issuerName === "string" && obj.issuerName.trim() ? obj.issuerName : DEFAULT_INVOICE_TEMPLATE.issuerName,
            ico: typeof obj.ico === "string" ? obj.ico : DEFAULT_INVOICE_TEMPLATE.ico,
            dic: typeof obj.dic === "string" ? obj.dic : DEFAULT_INVOICE_TEMPLATE.dic,
            vatNote: typeof obj.vatNote === "string" ? obj.vatNote : DEFAULT_INVOICE_TEMPLATE.vatNote,
            street: typeof obj.street === "string" ? obj.street : DEFAULT_INVOICE_TEMPLATE.street,
            city: typeof obj.city === "string" ? obj.city : DEFAULT_INVOICE_TEMPLATE.city,
            country: typeof obj.country === "string" ? obj.country : DEFAULT_INVOICE_TEMPLATE.country,
            registryNote: typeof obj.registryNote === "string" ? obj.registryNote : DEFAULT_INVOICE_TEMPLATE.registryNote,
            contactEmail: typeof obj.contactEmail === "string" ? obj.contactEmail : DEFAULT_INVOICE_TEMPLATE.contactEmail,
            bankAccount: typeof obj.bankAccount === "string" ? obj.bankAccount : DEFAULT_INVOICE_TEMPLATE.bankAccount,
            bankName: typeof obj.bankName === "string" ? obj.bankName : DEFAULT_INVOICE_TEMPLATE.bankName,
            iban: typeof obj.iban === "string" && obj.iban.trim() ? obj.iban : DEFAULT_INVOICE_TEMPLATE.iban,
            bic: typeof obj.bic === "string" ? obj.bic : DEFAULT_INVOICE_TEMPLATE.bic,
            currency: typeof obj.currency === "string" && obj.currency.trim() ? obj.currency : DEFAULT_INVOICE_TEMPLATE.currency,
            dueDays,
            title: typeof obj.title === "string" && obj.title.trim() ? obj.title : DEFAULT_INVOICE_TEMPLATE.title,
            accentColor: typeof obj.accentColor === "string" && /^#[0-9a-fA-F]{3,8}$/.test(obj.accentColor.trim())
                ? obj.accentColor.trim()
                : DEFAULT_INVOICE_TEMPLATE.accentColor,
            logoUrl: typeof obj.logoUrl === "string" ? obj.logoUrl : DEFAULT_INVOICE_TEMPLATE.logoUrl,
            stampUrl: typeof obj.stampUrl === "string" ? obj.stampUrl : DEFAULT_INVOICE_TEMPLATE.stampUrl,
            footerNote: typeof obj.footerNote === "string" ? obj.footerNote : DEFAULT_INVOICE_TEMPLATE.footerNote,
            customHtmlTemplate: typeof obj.customHtmlTemplate === "string" ? obj.customHtmlTemplate : "",
        };
    } catch {
        return { ...DEFAULT_INVOICE_TEMPLATE };
    }
}

export const SAMPLE_INVOICE_HTML_TEMPLATE = `<div style="font-family: system-ui, -apple-system, sans-serif; color: #1F3516; line-height: 1.5;">
  <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #1F3516; padding-bottom: 20px; margin-bottom: 28px;">
    <div>
      <h1 style="margin: 0; font-size: 26px; letter-spacing: -0.02em;">{{nadpis_dokladu}}</h1>
      <p style="margin: 6px 0 0; font-size: 14px; color: #4b5563;">Číslo dokladu: <strong>{{cislo_faktury}}</strong> · VS: <strong>{{vs}}</strong></p>
    </div>
    <div style="text-align: right; font-size: 13px;">
      <strong style="font-size: 16px;">{{dodavatel_nazev}}</strong><br />
      {{dodavatel_adresa}}<br />
      IČO: {{dodavatel_ico}} {{dodavatel_dic}}<br />
      <span style="color: #6b7280;">{{dph_poznamka}}</span>
    </div>
  </div>

  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 28px;">
    <div style="padding: 16px; border: 1px solid #e5e7eb; border-radius: 12px;">
      <p style="margin: 0 0 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #6b7280;"><strong>Odběratel</strong></p>
      <p style="margin: 0; font-size: 15px;"><strong>{{odberatel_nazev}}</strong></p>
      <p style="margin: 4px 0; font-size: 13px;">{{odberatel_ico_dic}}</p>
      <p style="margin: 4px 0; font-size: 13px;">{{odberatel_adresa}}</p>
      <p style="margin: 4px 0 0; font-size: 12px; color: #6b7280;">{{odberatel_kontakt}}</p>
    </div>
    <div style="padding: 16px; background: #f8faf7; border-radius: 12px; font-size: 13px;">
      <p style="margin: 0 0 6px;">Datum vystavení: <strong>{{datum_vystaveni}}</strong></p>
      <p style="margin: 0 0 6px;">Datum splatnosti: <strong>{{datum_splatnosti}}</strong></p>
      <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 10px 0;" />
      <p style="margin: 0 0 4px;">Bankovní účet: <strong>{{ucet}}</strong> ({{banka}})</p>
      <p style="margin: 0 0 4px;">IBAN: <strong>{{iban}}</strong></p>
      <p style="margin: 0;">BIC / SWIFT: <strong>{{bic}}</strong></p>
    </div>
  </div>

  <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 14px;">
    <thead>
      <tr style="border-bottom: 2px solid #1F3516; text-align: left;">
        <th style="padding: 10px 6px;">Položka</th>
        <th style="padding: 10px 6px; text-align: center;">Množství</th>
        <th style="padding: 10px 6px; text-align: right;">Cena / ks</th>
        <th style="padding: 10px 6px; text-align: right;">Celkem</th>
      </tr>
    </thead>
    <tbody>
      {{polozky_radky}}
    </tbody>
    <tfoot>
      <tr style="border-top: 2px solid #1F3516;">
        <td colspan="3" style="padding: 14px 6px; text-align: right;"><strong>CELKEM K ÚHRADĚ</strong></td>
        <td style="padding: 14px 6px; text-align: right; font-size: 20px;"><strong>{{celkem}} {{mena}}</strong></td>
      </tr>
    </tfoot>
  </table>

  <p style="font-size: 12px; color: #6b7280; margin-top: 16px;">{{dodavatel_rejstrik}}</p>
  <p style="font-size: 13px; margin-top: 6px;"><strong>{{poznamka_paticka}}</strong></p>
</div>`;

export function escapeHtml(value: unknown): string {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

export function buildOrderInvoiceLines(order: Order): { name: string; quantity: number; price: number; lineTotal: number }[] {
    const lines = (order.items || []).map((item) => {
        const qty = Number(item.quantity) || 1;
        const price = Number(item.price) || 0;
        return {
            name: item.name || "Produkt",
            quantity: qty,
            price,
            lineTotal: Math.round(qty * price * 100) / 100,
        };
    });

    const itemsSum = lines.reduce((acc, l) => acc + l.lineTotal, 0);
    const diff = Math.round(((Number(order.total) || 0) - itemsSum) * 100) / 100;
    if (diff > 0.5) {
        lines.push({
            name: "Doprava a balné",
            quantity: 1,
            price: diff,
            lineTotal: diff,
        });
    } else if (diff < -0.5) {
        lines.push({
            name: order.delivery_info?.promoCode ? `Sleva (${order.delivery_info.promoCode})` : "Sleva",
            quantity: 1,
            price: diff,
            lineTotal: diff,
        });
    }

    return lines;
}

export function renderCustomInvoiceHtml(
    templateHtml: string,
    order: Order,
    config: InvoiceTemplateConfig,
    locale = "cs-CZ"
): string {
    const issueDateObj = new Date(order.date || Date.now());
    const dueDateObj = new Date(issueDateObj);
    dueDateObj.setDate(dueDateObj.getDate() + (config.dueDays ?? 14));

    const delivery = order.delivery_info;
    const isCompany = Boolean(delivery?.isCompany);
    const customerName = isCompany
        ? delivery?.companyName || order.customer?.name || "Zákazník"
        : `${delivery?.firstName || ""} ${delivery?.lastName || ""}`.trim() || order.customer?.name || "Zákazník";

    const customerIcoDic = isCompany
        ? [delivery?.ico ? `IČO: ${delivery.ico}` : "", delivery?.dic ? `DIČ: ${delivery.dic}` : ""]
              .filter(Boolean)
              .join(" · ")
        : "";

    const useDeliveryForBilling = delivery?.billingSameAsDelivery !== false;
    const billStreet = useDeliveryForBilling
        ? `${delivery?.street || ""} ${delivery?.houseNumber || ""}`.trim()
        : `${delivery?.billingStreet || ""} ${delivery?.billingHouseNumber || ""}`.trim();
    const billCity = useDeliveryForBilling
        ? `${delivery?.zip || ""} ${delivery?.city || ""}`.trim()
        : `${delivery?.billingZip || ""} ${delivery?.billingCity || ""}`.trim();

    const customerAddress = [billStreet, billCity].filter(Boolean).join(", ");
    const customerContact = [order.customer?.email, delivery?.phone].filter(Boolean).join(" · ");
    const vs = order.id.replace(/\D/g, "").slice(-10) || order.id;

    const lines = buildOrderInvoiceLines(order);
    const rowsHtml = lines
        .map(
            (l) =>
                `<tr style="border-bottom: 1px solid #f3f4f6;">` +
                `<td style="padding: 10px 6px;"><strong>${escapeHtml(l.name)}</strong></td>` +
                `<td style="padding: 10px 6px; text-align: center;">${escapeHtml(l.quantity)}</td>` +
                `<td style="padding: 10px 6px; text-align: right;">${escapeHtml(l.price)} ${escapeHtml(config.currency)}</td>` +
                `<td style="padding: 10px 6px; text-align: right;"><strong>${escapeHtml(l.lineTotal)} ${escapeHtml(config.currency)}</strong></td>` +
                `</tr>`
        )
        .join("");

    const replacements: Record<string, string> = {
        nadpis_dokladu: escapeHtml(config.title),
        cislo_faktury: escapeHtml(order.id),
        vs: escapeHtml(vs),
        datum_vystaveni: escapeHtml(issueDateObj.toLocaleDateString(locale)),
        datum_splatnosti: escapeHtml(dueDateObj.toLocaleDateString(locale)),
        dodavatel_nazev: escapeHtml(config.issuerName),
        dodavatel_ico: escapeHtml(config.ico),
        dodavatel_dic: config.dic ? `· DIČ: ${escapeHtml(config.dic)}` : "",
        dodavatel_adresa: escapeHtml([config.street, config.city, config.country].filter(Boolean).join(", ")),
        dodavatel_rejstrik: escapeHtml(config.registryNote),
        dph_poznamka: escapeHtml(config.vatNote),
        ucet: escapeHtml(config.bankAccount),
        banka: escapeHtml(config.bankName),
        iban: escapeHtml(config.iban),
        bic: escapeHtml(config.bic),
        odberatel_nazev: escapeHtml(customerName),
        odberatel_ico_dic: escapeHtml(customerIcoDic),
        odberatel_adresa: escapeHtml(customerAddress),
        odberatel_kontakt: escapeHtml(customerContact),
        polozky_radky: rowsHtml,
        celkem: escapeHtml(order.total),
        mena: escapeHtml(config.currency),
        poznamka_paticka: escapeHtml(config.footerNote),
    };

    return templateHtml.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key: string) => {
        return key in replacements ? replacements[key] : "";
    });
}

let domPurifyPromise: Promise<any> | undefined;

function loadDOMPurify() {
    domPurifyPromise ??= import("dompurify").then((mod) => mod.default ?? mod);
    return domPurifyPromise;
}

const ALLOWED_INVOICE_ELEMENTS = [
    "div",
    "section",
    "header",
    "footer",
    "table",
    "thead",
    "tbody",
    "tfoot",
    "tr",
    "th",
    "td",
    "h1",
    "h2",
    "h3",
    "h4",
    "p",
    "span",
    "strong",
    "b",
    "em",
    "i",
    "small",
    "hr",
    "br",
    "ul",
    "ol",
    "li",
    "img",
];

const ALLOWED_INVOICE_ATTRIBUTES = ["class", "style", "colspan", "rowspan", "src", "alt", "width", "height"];

/**
 * Bezpečné vykreslení uživatelské HTML šablony faktury pomocí nativního Sanitizer API
 * (`Element.prototype.setHTML`) s lazy-loaded fallbackem na `DOMPurify`.
 */
export async function safeSetInvoiceHtml(el: HTMLElement, html: string): Promise<void> {
    if (typeof Element !== "undefined" && "setHTML" in Element.prototype) {
        try {
            (el as any).setHTML(html, {
                sanitizer: {
                    elements: ALLOWED_INVOICE_ELEMENTS,
                    attributes: ALLOWED_INVOICE_ATTRIBUTES,
                },
            });
            return;
        } catch {
            // Pokud starší experimentální implementace vyhodí chybu konfigurace, přejdeme na DOMPurify níže.
        }
    }

    const DOMPurify = await loadDOMPurify();
    el.innerHTML = DOMPurify.sanitize(html, {
        ALLOWED_TAGS: [...ALLOWED_INVOICE_ELEMENTS, "#text"],
        ALLOWED_ATTR: ALLOWED_INVOICE_ATTRIBUTES,
        ALLOW_ARIA_ATTR: false,
        ALLOW_DATA_ATTR: false,
        KEEP_CONTENT: false,
    });
}
