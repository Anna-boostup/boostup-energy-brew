/**
 * Odstoupení od smlouvy online (§ 1830a občanského zákoníku, směrnice (EU) 2023/2673).
 * Povinné smí být jen jméno, označení smlouvy a e-mail pro potvrzení. Ostatní údaje jsou dobrovolné.
 */
export interface WithdrawalStatement {
    customerName: string;
    orderId: string;
    customerEmail: string;
    itemsDescription: string;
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
    const statement: WithdrawalStatement = {
        customerName: clean(body?.customerName, 200),
        orderId: clean(body?.orderId, 100).replace(/^#\s*/, ''),
        customerEmail: clean(body?.customerEmail, 254),
        itemsDescription: clean(body?.itemsDescription, 2000),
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
        ['Vracené zboží', statement.itemsDescription || 'Celá objednávka'],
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
