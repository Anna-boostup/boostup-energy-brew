import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export interface PdfInvoiceTemplate {
    issuerName?: string;
    ico?: string;
    dic?: string;
    vatNote?: string;
    street?: string;
    city?: string;
    country?: string;
    registryNote?: string;
    contactEmail?: string;
    bankAccount?: string;
    bankName?: string;
    iban?: string;
    bic?: string;
    currency?: string;
    dueDays?: number;
    title?: string;
    footerNote?: string;
}

const DEFAULT_PDF_TEMPLATE: Required<PdfInvoiceTemplate> = {
    issuerName: 'BoostUp Supplements s.r.o.',
    ico: '24045560',
    dic: '',
    vatNote: 'Nejsme platci DPH.',
    street: 'Chaloupkova 3002/1a, Kralovo Pole',
    city: '612 00 Brno',
    country: 'Ceska republika',
    registryNote: 'Spolecnost zapsana u Krajskeho soudu v Brne, oddil C, vlozka 148762.',
    contactEmail: 'fakturace@drinkboostup.cz',
    bankAccount: '6654376004/5500',
    bankName: 'Raiffeisenbank',
    iban: 'CZ4755000000006654376004',
    bic: 'RZBCCZPP',
    currency: 'Kc',
    dueDays: 14,
    title: 'FAKTURA - DANOVY DOKLAD',
    footerNote: 'Dekujeme za vasi objednavku!',
};

/**
 * StandardFonts.Helvetica používá WinAnsi kódování, které neumí české háčky (ř, č, ě, ů, ď, ť, ň).
 * Bezpečně převede diakritiku na čitelné ASCII znaky, aby generování PDF nikdy nespadlo na datech z ARES.
 */
export function normalizePdfText(value: unknown): string {
    return String(value ?? '')
        .replace(/–|—/g, '-')
        .replace(/„|“|”/g, '"')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\x20-\x7E]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function parseTemplate(raw: unknown): Required<PdfInvoiceTemplate> {
    try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            return { ...DEFAULT_PDF_TEMPLATE };
        }
        const obj = parsed as PdfInvoiceTemplate;
        const dueDays = Number.isFinite(Number(obj.dueDays))
            ? Math.max(0, Math.min(90, Math.round(Number(obj.dueDays))))
            : DEFAULT_PDF_TEMPLATE.dueDays;
        return {
            issuerName: obj.issuerName || DEFAULT_PDF_TEMPLATE.issuerName,
            ico: obj.ico ?? DEFAULT_PDF_TEMPLATE.ico,
            dic: obj.dic ?? DEFAULT_PDF_TEMPLATE.dic,
            vatNote: obj.vatNote ?? DEFAULT_PDF_TEMPLATE.vatNote,
            street: obj.street ?? DEFAULT_PDF_TEMPLATE.street,
            city: obj.city ?? DEFAULT_PDF_TEMPLATE.city,
            country: obj.country ?? DEFAULT_PDF_TEMPLATE.country,
            registryNote: obj.registryNote ?? DEFAULT_PDF_TEMPLATE.registryNote,
            contactEmail: obj.contactEmail ?? DEFAULT_PDF_TEMPLATE.contactEmail,
            bankAccount: obj.bankAccount ?? DEFAULT_PDF_TEMPLATE.bankAccount,
            bankName: obj.bankName ?? DEFAULT_PDF_TEMPLATE.bankName,
            iban: obj.iban || DEFAULT_PDF_TEMPLATE.iban,
            bic: obj.bic ?? DEFAULT_PDF_TEMPLATE.bic,
            currency: obj.currency || DEFAULT_PDF_TEMPLATE.currency,
            dueDays,
            title: obj.title || DEFAULT_PDF_TEMPLATE.title,
            footerNote: obj.footerNote ?? DEFAULT_PDF_TEMPLATE.footerNote,
        };
    } catch {
        return { ...DEFAULT_PDF_TEMPLATE };
    }
}

// Sdílené generování PDF faktury (daňový doklad). Používá ho zabezpečený endpoint /api/generate-invoice.
export async function buildInvoicePdf(order: any, rawTemplate?: unknown): Promise<Uint8Array> {
    const tpl = parseTemplate(rawTemplate);
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([595.28, 841.89]); // A4
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    const brandColor = rgb(0.12, 0.21, 0.09);
    const mutedColor = rgb(0.38, 0.4, 0.42);
    const lineColor = rgb(0.85, 0.87, 0.85);

    const draw = (text: unknown, x: number, yPos: number, size = 10, isBold = false, color = rgb(0.1, 0.1, 0.1)) => {
        const safe = normalizePdfText(text);
        if (!safe) return;
        page.drawText(safe, { x, y: yPos, size, font: isBold ? boldFont : font, color });
    };

    const vs = String(order.id || '').replace(/\D/g, '').slice(-10) || String(order.id || '');
    let y = 790;

    draw(tpl.title, 50, y, 18, true, brandColor);
    y -= 20;
    draw(`Cislo dokladu: ${order.id}   |   Variabilni symbol: ${vs}`, 50, y, 10, false, mutedColor);
    y -= 16;
    page.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 1.5, color: brandColor });
    y -= 28;

    // Dodavatel & Odberatel
    draw('DODAVATEL', 50, y, 9, true, mutedColor);
    draw('ODBERATEL', 310, y, 9, true, mutedColor);
    y -= 16;

    let leftY = y;
    draw(tpl.issuerName, 50, leftY, 11, true);
    leftY -= 14;
    if (tpl.street) {
        draw(tpl.street, 50, leftY, 9.5);
        leftY -= 13;
    }
    if (tpl.city || tpl.country) {
        draw([tpl.city, tpl.country].filter(Boolean).join(', '), 50, leftY, 9.5);
        leftY -= 13;
    }
    if (tpl.ico) {
        draw(`ICO: ${tpl.ico}${tpl.dic ? `   DIC: ${tpl.dic}` : ''}`, 50, leftY, 9.5, true);
        leftY -= 13;
    }
    if (tpl.vatNote) {
        draw(tpl.vatNote, 50, leftY, 8.5, false, mutedColor);
        leftY -= 13;
    }

    const delivery = order.delivery_info || {};
    const customerName = delivery.isCompany
        ? delivery.companyName || order.customer_name || 'Zakaznik'
        : `${delivery.firstName || ''} ${delivery.lastName || ''}`.trim() || order.customer_name || 'Zakaznik';

    let rightY = y;
    draw(customerName, 310, rightY, 11, true);
    rightY -= 14;

    if (delivery.isCompany && delivery.ico) {
        draw(`ICO: ${delivery.ico}${delivery.dic ? `   DIC: ${delivery.dic}` : ''}`, 310, rightY, 9.5, true);
        rightY -= 13;
    }

    const sameAsDelivery = delivery.billingSameAsDelivery !== false;
    const custStreet = sameAsDelivery
        ? `${delivery.street || ''} ${delivery.houseNumber || ''}`.trim()
        : `${delivery.billingStreet || ''} ${delivery.billingHouseNumber || ''}`.trim();
    const custCity = sameAsDelivery
        ? `${delivery.zip || ''} ${delivery.city || ''}`.trim()
        : `${delivery.billingZip || ''} ${delivery.billingCity || ''}`.trim();

    if (custStreet) {
        draw(custStreet, 310, rightY, 9.5);
        rightY -= 13;
    }
    if (custCity) {
        draw(custCity, 310, rightY, 9.5);
        rightY -= 13;
    }
    const custEmail = order.customer_email || order.customer?.email || delivery.email || '';
    if (custEmail) {
        draw(custEmail, 310, rightY, 9, false, mutedColor);
        rightY -= 13;
    }

    y = Math.min(leftY, rightY) - 18;

    // Platebni a casove udaje
    page.drawRectangle({
        x: 50,
        y: y - 54,
        width: 495,
        height: 62,
        color: rgb(0.97, 0.98, 0.96),
        borderColor: lineColor,
        borderWidth: 1,
    });

    const issueDate = new Date(order.created_at || order.date || Date.now());
    const dueDate = new Date(issueDate);
    dueDate.setDate(dueDate.getDate() + tpl.dueDays);

    draw(`Datum vystaveni: ${issueDate.toLocaleDateString('cs-CZ')}`, 64, y - 14, 9.5);
    draw(`Datum splatnosti: ${dueDate.toLocaleDateString('cs-CZ')}`, 64, y - 30, 9.5, true);
    draw(`Variabilni symbol: ${vs}`, 64, y - 45, 9.5);

    draw(`Bankovni ucet: ${tpl.bankAccount} (${tpl.bankName})`, 280, y - 14, 9.5, true);
    draw(`IBAN: ${tpl.iban}`, 280, y - 30, 9.5);
    if (tpl.bic) {
        draw(`BIC / SWIFT: ${tpl.bic}`, 280, y - 45, 9, false, mutedColor);
    }

    y -= 84;

    // Tabulka polozek
    draw('Polozka', 50, y, 9.5, true, brandColor);
    draw('Mnozstvi', 340, y, 9.5, true, brandColor);
    draw('Cena / ks', 415, y, 9.5, true, brandColor);
    draw('Celkem', 490, y, 9.5, true, brandColor);
    y -= 10;
    page.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 1, color: brandColor });
    y -= 18;

    const rawItems = Array.isArray(order.items) ? order.items : [];
    let itemsSum = 0;
    for (const item of rawItems) {
        const qty = Number(item.quantity) || 1;
        const unitPrice = Number(item.price) || 0;
        const lineTotal = Math.round(qty * unitPrice * 100) / 100;
        itemsSum += lineTotal;

        draw(String(item.name || 'Produkt').slice(0, 56), 50, y, 9.5);
        draw(String(qty), 355, y, 9.5);
        draw(`${unitPrice} ${tpl.currency}`, 415, y, 9.5);
        draw(`${lineTotal} ${tpl.currency}`, 490, y, 9.5, true);
        y -= 18;
        if (y < 140) break;
    }

    const totalNum = Number(order.total) || 0;
    const diff = Math.round((totalNum - itemsSum) * 100) / 100;
    if (Math.abs(diff) > 0.5 && y >= 140) {
        const label = diff > 0 ? 'Doprava a balne' : 'Sleva';
        draw(label, 50, y, 9.5);
        draw('1', 355, y, 9.5);
        draw(`${diff} ${tpl.currency}`, 415, y, 9.5);
        draw(`${diff} ${tpl.currency}`, 490, y, 9.5, true);
        y -= 18;
    }

    y -= 6;
    page.drawLine({ start: { x: 50, y }, end: { x: 545, y }, thickness: 1.5, color: brandColor });
    y -= 22;

    draw('CELKEM K UHRADE:', 320, y, 12, true, brandColor);
    draw(`${totalNum} ${tpl.currency}`, 465, y, 13, true, brandColor);

    // Paticka
    let footerY = 85;
    page.drawLine({ start: { x: 50, y: footerY + 14 }, end: { x: 545, y: footerY + 14 }, thickness: 0.5, color: lineColor });
    if (tpl.footerNote) {
        draw(tpl.footerNote, 50, footerY, 9.5, true);
        footerY -= 14;
    }
    if (tpl.registryNote) {
        draw(tpl.registryNote, 50, footerY, 8, false, mutedColor);
        footerY -= 12;
    }
    if (tpl.contactEmail) {
        draw(`Kontakt: ${tpl.contactEmail}`, 50, footerY, 8, false, mutedColor);
    }

    return await pdfDoc.save();
}
