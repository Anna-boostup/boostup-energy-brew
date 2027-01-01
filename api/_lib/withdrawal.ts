/**
 * Odstoupení od smlouvy online (§ 1830a občanského zákoníku, směrnice (EU) 2023/2673).
 * Povinné smí být jen jméno, označení smlouvy a e-mail pro potvrzení. Ostatní údaje jsou dobrovolné.
 */
export interface WithdrawalStatement {
    customerName: string;
    orderId: string;
    customerEmail: string;
    isPartial: boolean;
    partialNote: string;
    bankAccount: string;
    submittedAt: Date;
}

const EMAIL_PATTERN = /^[^\s@<>"',;:()[\]\\]+@[^\s@<>"',;:()[\]\\]+\.[^\s@<>"',;:()[\]\\]+$/;

const clean = (value: unknown, maxLength: number) =>
    (typeof value === 'string' ? value : '').trim().slice(0, maxLength);

export function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function parseWithdrawal(
    body: Record<string, unknown> | null | undefined,
    submittedAt = new Date()
): { statement: WithdrawalStatement } | { error: string } {
    // Honeypot: skryté pole vyplní jen robot. Chybu vracíme viditelně, ať nikdo neodejde
    // s pocitem, že odstoupil, kdyby pole výjimečně vyplnil prohlížeč.
    if (clean(body?.leaveBlank, 100)) {
        return { error: 'Odstoupení se nepodařilo odeslat. Pošlete nám ho prosím na info@drinkboostup.cz.' };
    }
    const isPartial = body?.isPartial === true;
    const statement: WithdrawalStatement = {
        customerName: clean(body?.customerName, 200),
        orderId: clean(body?.orderId, 100).replace(/^#\s*/, ''),
        customerEmail: clean(body?.customerEmail, 254),
        isPartial,
        partialNote: isPartial ? clean(body?.partialNote, 2000) : '',
        bankAccount: clean(body?.bankAccount, 100),
        submittedAt,
    };
    if (!statement.customerName || !statement.orderId || !statement.customerEmail) {
        return { error: 'Vyplňte prosím jméno, číslo objednávky a e-mail.' };
    }
    if (!EMAIL_PATTERN.test(statement.customerEmail)) {
        return { error: 'Zkontrolujte prosím e-mail, pošleme na něj potvrzení.' };
    }
    return { statement };
}

export function formatSubmittedAt(date: Date): string {
    return new Intl.DateTimeFormat('cs-CZ', {
        timeZone: 'Europe/Prague',
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
    }).format(date);
}

/** Obsah prohlášení s datem a časem odeslání. Potvrzení zákazníkovi ho ze zákona musí obsahovat. */
export function buildWithdrawalSummaryHtml(statement: WithdrawalStatement): string {
    const rows: [string, string][] = [
        ['Prohlášení', 'Odstupuji od smlouvy k uvedené objednávce.'],
        ['Jméno', statement.customerName],
        ['Číslo objednávky', statement.orderId],
        ['E-mail', statement.customerEmail],
        ['Rozsah', statement.isPartial ? 'Část objednávky' : 'Celá objednávka'],
        ...(statement.partialNote ? [['Vracené zboží', statement.partialNote] as [string, string]] : []),
        ...(statement.bankAccount ? [['Účet pro vrácení peněz', statement.bankAccount] as [string, string]] : []),
        ['Odesláno', formatSubmittedAt(statement.submittedAt)],
    ];
    return `
        <div style="background:#f9fafb;padding:24px;border-radius:16px;margin:24px 0;border:1px solid #f3f4f6;text-align:left">
            <p style="margin:0 0 12px 0;font-size:16px;font-weight:bold;color:#3a572c">Obsah odstoupení od smlouvy</p>
            ${rows
                .map(
                    ([label, value]) =>
                        `<p style="margin:0 0 8px 0;font-size:14px;color:#4b5563"><strong>${label}:</strong> ${escapeHtml(value).replace(/\r?\n/g, '<br/>')}</p>`
                )
                .join('')}
        </div>`;
}

/** Pokyny k vrácení. Do potvrzení patří vždy, i když je upravená šablona nemá. */
export const WITHDRAWAL_RETURN_HTML = `
        <div style="margin:24px 0;font-size:14px;color:#4b5563;line-height:1.6;text-align:left">
            <p style="margin:0 0 8px 0;font-size:16px;font-weight:bold;color:#3a572c">Jak zboží vrátit</p>
            <p style="margin:0 0 8px 0">Neotevřené zboží pošlete nejpozději do 14 dnů od odstoupení na adresu:</p>
            <p style="margin:0"><strong>BoostUp Supplements s.r.o.</strong><br/>Chaloupkova 3002/1a, Královo Pole, 612 00 Brno</p>
        </div>`;

/** Kolik odstoupení z jednoho e-mailu přijmeme za hodinu. */
export const MAX_WITHDRAWALS_PER_HOUR = 5;

export function appendToEmail(html: string, extra: string): string {
    return html.includes('</body>') ? html.replace('</body>', () => `${extra}</body>`) : html + extra;
}

/** Odkaz s předvyplněným číslem objednávky. E-mail do adresy nepatří. */
export function buildWithdrawalNoticeHtml(baseUrl: string, orderNumber: string): string {
    const url = `${baseUrl}/odstoupeni-od-smlouvy?orderId=${encodeURIComponent(orderNumber)}`;
    return `Do 14 dnů od převzetí zboží máš právo <a href="${url}" style="color:#3a572c;font-weight:600">odstoupit od smlouvy</a>.`;
}
