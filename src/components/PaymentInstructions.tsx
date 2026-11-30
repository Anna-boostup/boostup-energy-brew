import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, CheckCircle2, QrCode } from 'lucide-react';
import { SITE_CONTENT } from '@/config/site-content';
import { Button } from './ui/button';
import { useToast } from '@/hooks/use-toast';

interface PaymentInstructionsProps {
    orderNumber: string;
    amount: number;
}

const PaymentInstructions = ({ orderNumber, amount }: PaymentInstructionsProps) => {
    const { toast } = useToast();
    const bank = SITE_CONTENT.bankInfo;

    // Generate QR payment string (SPD format)
    // Variable symbol must be numeric
    const vs = orderNumber.replace(/\D/g, '') || orderNumber;
    const qrValue = `SPD*1.0*ACC:${bank.iban}*AM:${amount}*CC:${bank.currency}*VS:${vs}*MSG:${bank.qrMessage} ${orderNumber}`;

    const copyToClipboard = (text: string, label: string) => {
        navigator.clipboard.writeText(text);
        toast({
            title: "Zkopírováno",
            description: `${label} byl zkopírován do schránky.`,
        });
    };

    return (
        <div className="bg-bu-cream/75 border-2 border-forest rounded-card p-5 sm:p-7 space-y-6 text-left min-w-0">
            <div className="flex items-center gap-3.5 pb-4 border-b-2 border-forest/15">
                <div className="w-10 h-10 bg-bu-lime border-2 border-forest-deep rounded-[12px] flex items-center justify-center text-forest-deep shrink-0">
                    <QrCode className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                    <h3 className="text-lg sm:text-xl font-extrabold text-forest uppercase leading-tight">Pokyny k platbě</h3>
                    <p className="text-xs sm:text-sm text-forest-deep/80 font-medium">Prosíme o úhradu převodem na účet</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start min-w-0">
                <div className="space-y-4 min-w-0">
                    <div className="space-y-1 min-w-0">
                        <p className="text-[11px] font-extrabold text-forest uppercase tracking-wider">Číslo účtu</p>
                        <div className="flex items-center justify-between gap-2 bg-white p-3 rounded-[14px] border-2 border-forest/30 min-w-0">
                            <span className="font-mono font-bold text-base sm:text-lg text-forest-deep break-all">
                                {bank.accountNumber}/{bank.bankCode}
                            </span>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Zkopírovat číslo účtu"
                                className="h-8 w-8 shrink-0 rounded-full hover:bg-bu-lime text-forest-deep transition-colors"
                                onClick={() => copyToClipboard(`${bank.accountNumber}/${bank.bankCode}`, "Číslo účtu")}
                            >
                                <Copy className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>

                    <div className="space-y-1 min-w-0">
                        <p className="text-[11px] font-extrabold text-forest uppercase tracking-wider">Variabilní symbol</p>
                        <div className="flex items-center justify-between gap-2 bg-white p-3 rounded-[14px] border-2 border-forest/30 min-w-0" data-sentry-mask>
                            <span className="font-mono font-bold text-base sm:text-lg text-forest-deep break-all">{vs}</span>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Zkopírovat variabilní symbol"
                                className="h-8 w-8 shrink-0 rounded-full hover:bg-bu-lime text-forest-deep transition-colors"
                                onClick={() => copyToClipboard(vs, "Variabilní symbol")}
                            >
                                <Copy className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>

                    <div className="space-y-1 min-w-0">
                        <p className="text-[11px] font-extrabold text-forest uppercase tracking-wider">Částka k úhradě</p>
                        <div className="flex items-center justify-between gap-2 bg-bu-lime/40 p-3 rounded-[14px] border-2 border-forest min-w-0" data-sentry-mask>
                            <span className="font-mono font-extrabold text-base sm:text-lg text-forest-deep break-all">{amount}.00 Kč</span>
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Zkopírovat částku"
                                className="h-8 w-8 shrink-0 rounded-full hover:bg-white text-forest-deep transition-colors"
                                onClick={() => copyToClipboard(amount.toString(), "Částka")}
                            >
                                <Copy className="w-4 h-4" />
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="flex flex-col items-center justify-center p-5 bg-white rounded-card border-2 border-forest shadow-[4px_4px_0_0_#3A572C]" data-sentry-block>
                    <div className="p-2 bg-white rounded-lg">
                        <QRCodeSVG
                            value={qrValue}
                            size={168}
                            level="M"
                            includeMargin={false}
                            aria-label="QR kód pro bankovní platbu"
                            className="max-w-full h-auto"
                        />
                    </div>
                    <p className="mt-3 text-[10px] font-extrabold text-forest-deep uppercase tracking-wider text-center leading-tight">
                        Naskenujte v bankovní aplikaci<br />pro rychlou platbu
                    </p>
                </div>
            </div>

            <div className="bg-bu-lime/35 border-2 border-forest/35 rounded-[16px] p-4 flex items-start sm:items-center gap-3.5">
                <div className="w-9 h-9 bg-forest-deep rounded-full flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5 text-bu-lime" />
                </div>
                <p className="text-xs leading-relaxed text-forest-deep font-medium min-w-0 break-words">
                    Objednávku začneme zpracovávat ihned po připsání platby na náš účet. V případě dotazů k platbě nás kontaktujte na{' '}
                    <a href="mailto:fakturace@drinkboostup.cz" className="font-extrabold text-forest underline">
                        fakturace@drinkboostup.cz
                    </a>.
                </p>
            </div>
        </div>
    );
};

export default PaymentInstructions;
