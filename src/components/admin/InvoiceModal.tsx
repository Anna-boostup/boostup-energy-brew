import React, { useEffect, useRef, useState } from "react";
import { Order } from "@/context/InventoryContext";
import { Dialog, DialogContent, DialogTrigger, DialogClose, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FileText, Download, Printer, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useContent } from "@/context/ContentContext";
import { supabase } from "@/lib/supabase";
import { useToast } from "@/components/ui/use-toast";
import { useInvoiceTemplate } from "@/hooks/useInvoiceTemplate";
import {
    InvoiceTemplateConfig,
    buildOrderInvoiceLines,
    renderCustomInvoiceHtml,
    safeSetInvoiceHtml,
} from "@/config/invoice-template";

interface InvoiceModalProps {
    order: Order;
    children?: React.ReactNode;
    templateOverride?: InvoiceTemplateConfig;
}

export const InvoiceDocumentPreview: React.FC<{
    order: Order;
    template: InvoiceTemplateConfig;
    lang?: string;
    labels?: any;
}> = ({ order, template, lang = "cs", labels }) => {
    const customHtmlRef = useRef<HTMLDivElement>(null);
    const hasCustomHtml = Boolean(template.customHtmlTemplate && template.customHtmlTemplate.trim());
    const locale = lang === "en" ? "en-GB" : "cs-CZ";

    useEffect(() => {
        if (!hasCustomHtml || !customHtmlRef.current) return;
        const rendered = renderCustomInvoiceHtml(template.customHtmlTemplate, order, template, locale);
        void safeSetInvoiceHtml(customHtmlRef.current, rendered);
    }, [hasCustomHtml, template, order, locale]);

    const generateSpad = () => {
        const cleanIban = (template.iban || "").replace(/\s+/g, "").toUpperCase();
        const vs = order.id.replace(/\D/g, "").slice(-10) || "0";
        const amount = (Number(order.total) || 0).toFixed(2);
        return `SPD*1.0*ACC:${cleanIban}*AM:${amount}*CC:CZK*VS:${vs}`;
    };

    const formatDate = (date: string) => {
        return new Date(date || Date.now()).toLocaleDateString(locale, {
            year: "numeric",
            month: "long",
            day: "numeric",
        });
    };

    const formatDueDate = (date: string) => {
        const d = new Date(date || Date.now());
        d.setDate(d.getDate() + (template.dueDays ?? 14));
        return d.toLocaleDateString(locale, {
            year: "numeric",
            month: "long",
            day: "numeric",
        });
    };

    const lines = buildOrderInvoiceLines(order);
    const vs = order.id.replace(/\D/g, "").slice(-10) || order.id;

    if (hasCustomHtml) {
        return (
            <div className="flex flex-col min-h-[980px] justify-between text-zinc-900">
                <div ref={customHtmlRef} />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 items-end pt-8 mt-8 border-t border-zinc-200">
                    <div>
                        <p className="font-bold mb-2 uppercase text-[11px] tracking-widest text-zinc-400">
                            {labels?.qr || "QR Platba"}
                        </p>
                        <div className="p-3 bg-white border border-zinc-200 rounded-xl inline-block shadow-sm">
                            <QRCodeSVG value={generateSpad()} size={116} />
                        </div>
                    </div>
                    <div className="text-right space-y-2 text-xs text-zinc-500">
                        {template.stampUrl && (
                            <img
                                src={template.stampUrl}
                                alt="Razítko a podpis"
                                className="h-20 w-auto object-contain ml-auto mb-2"
                            />
                        )}
                        {template.contactEmail && <p>Kontakt: {template.contactEmail}</p>}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col min-h-[980px] justify-between">
            <div>
                {/* Header */}
                <div
                    className="flex flex-col sm:flex-row justify-between items-start gap-6 mb-12 border-b-2 pb-8"
                    style={{ borderColor: template.accentColor || "#1F3516" }}
                >
                    <div className="flex items-center gap-4">
                        {template.logoUrl && (
                            <img
                                src={template.logoUrl}
                                alt={template.issuerName}
                                className="h-14 w-auto max-w-[160px] object-contain"
                            />
                        )}
                        <div>
                            <h1
                                className="text-2xl sm:text-3xl font-bold tracking-tight"
                                style={{ color: template.accentColor || "#1F3516" }}
                            >
                                {template.title || labels?.title || "FAKTURA – DAŇOVÝ DOKLAD"}
                            </h1>
                            <p className="text-zinc-500 mt-1 text-sm font-medium">
                                {labels?.docNumber || "Číslo dokladu"}: <strong className="text-zinc-800">{order.id}</strong> · VS:{" "}
                                <strong className="text-zinc-800">{vs}</strong>
                            </p>
                        </div>
                    </div>
                    <div className="sm:text-right text-sm">
                        <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1">
                            Dodavatel
                        </p>
                        <h2
                            className="font-black text-base sm:text-lg uppercase tracking-wider mb-1"
                            style={{ color: template.accentColor || "#1F3516" }}
                        >
                            {template.issuerName}
                        </h2>
                        <p className="text-zinc-600">{template.street}</p>
                        <p className="text-zinc-600">
                            {template.city}
                            {template.country ? `, ${template.country}` : ""}
                        </p>
                        <p className="text-zinc-800 font-semibold mt-1">
                            IČO: {template.ico}
                            {template.dic ? ` · DIČ: ${template.dic}` : ""}
                        </p>
                        {template.vatNote && (
                            <p className="text-xs text-zinc-500 mt-0.5">{template.vatNote}</p>
                        )}
                    </div>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-12 mb-12">
                    <div>
                        <h3
                            className="font-bold mb-3 uppercase text-xs tracking-wider"
                            style={{ color: template.accentColor || "#1F3516" }}
                        >
                            {labels?.customer || "Odběratel"}
                        </h3>
                        <div className="space-y-1 text-sm">
                            {order.delivery_info?.isCompany ? (
                                <>
                                    <p className="font-black text-lg text-zinc-900">
                                        {order.delivery_info.companyName}
                                    </p>
                                    {order.delivery_info.ico && (
                                        <p className="text-zinc-700 font-medium">IČO: {order.delivery_info.ico}</p>
                                    )}
                                    {order.delivery_info.dic && (
                                        <p className="text-zinc-700 font-medium">DIČ: {order.delivery_info.dic}</p>
                                    )}
                                    {order.delivery_info.firstName && (
                                        <p className="text-zinc-500 mt-1 text-xs">
                                            Kontaktní osoba: {order.delivery_info.firstName}{" "}
                                            {order.delivery_info.lastName}
                                        </p>
                                    )}
                                </>
                            ) : (
                                <p className="font-black text-lg text-zinc-900">
                                    {`${order.delivery_info?.firstName || ""} ${order.delivery_info?.lastName || ""}`.trim() ||
                                        order.customer?.name ||
                                        "Zákazník"}
                                </p>
                            )}
                            {order.delivery_info?.phone && (
                                <p className="text-zinc-600">{order.delivery_info.phone}</p>
                            )}
                            {order.customer?.email && (
                                <p className="text-zinc-600">{order.customer.email}</p>
                            )}

                            <div className="mt-4 pt-4 border-t border-zinc-100">
                                <p className="font-bold text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
                                    {order.delivery_info?.isCompany ? "Fakturační adresa" : "Adresa"}
                                </p>
                                {order.delivery_info?.billingSameAsDelivery !== false ? (
                                    <>
                                        <p className="text-zinc-700">
                                            {order.delivery_info?.street} {order.delivery_info?.houseNumber}
                                        </p>
                                        <p className="text-zinc-700">
                                            {order.delivery_info?.zip} {order.delivery_info?.city}
                                        </p>
                                    </>
                                ) : (
                                    <>
                                        <p className="text-zinc-700">
                                            {order.delivery_info?.billingStreet}{" "}
                                            {order.delivery_info?.billingHouseNumber}
                                        </p>
                                        <p className="text-zinc-700">
                                            {order.delivery_info?.billingZip} {order.delivery_info?.billingCity}
                                        </p>
                                    </>
                                )}
                            </div>

                            {order.delivery_info?.billingSameAsDelivery === false && (
                                <div className="mt-2 pt-2 border-t border-zinc-50">
                                    <p className="font-bold text-[10px] uppercase tracking-wider text-zinc-400 mb-1">
                                        Doručovací adresa
                                    </p>
                                    <p className="text-zinc-700">
                                        {order.delivery_info?.street} {order.delivery_info?.houseNumber}
                                    </p>
                                    <p className="text-zinc-700">
                                        {order.delivery_info?.zip} {order.delivery_info?.city}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-zinc-50 p-6 rounded-2xl border border-zinc-100">
                        <div className="space-y-3">
                            <div className="flex justify-between text-sm">
                                <span className="text-zinc-500">{labels?.issueDate || "Datum vystavení"}</span>
                                <span className="font-bold text-zinc-900">{formatDate(order.date)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-zinc-500">{labels?.dueDate || "Datum splatnosti"}</span>
                                <span className="font-bold text-zinc-900">{formatDueDate(order.date)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                                <span className="text-zinc-500">Variabilní symbol</span>
                                <span className="font-bold font-mono text-zinc-900">{vs}</span>
                            </div>
                            <div className="pt-3 border-t border-zinc-200 space-y-1 text-xs">
                                <p className="text-[10px] font-black uppercase tracking-widest text-zinc-400 mb-1.5">
                                    Platební údaje ({template.bankName})
                                </p>
                                <p className="font-bold text-zinc-800">Účet: {template.bankAccount}</p>
                                <p className="font-mono text-zinc-700">IBAN: {template.iban}</p>
                                {template.bic && <p className="font-mono text-zinc-500">BIC: {template.bic}</p>}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Items Table */}
                <div className="mb-10">
                    <table className="w-full text-sm">
                        <thead>
                            <tr
                                className="border-b-2 text-left"
                                style={{ borderColor: template.accentColor || "#1F3516" }}
                            >
                                <th className="py-3.5 font-black uppercase tracking-widest text-[11px] text-zinc-700">
                                    {labels?.labels?.item || "Položka"}
                                </th>
                                <th className="py-3.5 text-center font-black uppercase tracking-widest text-[11px] text-zinc-700">
                                    {labels?.labels?.qty || "Množství"}
                                </th>
                                <th className="py-3.5 text-right font-black uppercase tracking-widest text-[11px] text-zinc-700">
                                    {labels?.labels?.price || "Cena / ks"}
                                </th>
                                <th className="py-3.5 text-right font-black uppercase tracking-widest text-[11px] text-zinc-700">
                                    {labels?.labels?.total || "Celkem"}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-100">
                            {lines.map((line, i) => (
                                <tr key={i}>
                                    <td className="py-3.5 font-bold text-zinc-900">{line.name}</td>
                                    <td className="py-3.5 text-center text-zinc-700">{line.quantity}</td>
                                    <td className="py-3.5 text-right text-zinc-700">
                                        {line.price} {template.currency}
                                    </td>
                                    <td className="py-3.5 text-right font-bold text-zinc-900">
                                        {line.lineTotal} {template.currency}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                        <tfoot>
                            <tr
                                className="border-t-2"
                                style={{ borderColor: template.accentColor || "#1F3516" }}
                            >
                                <td
                                    colSpan={3}
                                    className="py-5 text-right font-black uppercase tracking-widest text-xs sm:text-sm text-zinc-700 pr-4"
                                >
                                    {labels?.labels?.grandTotal || "Celkem k úhradě"}
                                </td>
                                <td
                                    className="py-5 text-right font-black text-xl sm:text-2xl"
                                    style={{ color: template.accentColor || "#1F3516" }}
                                >
                                    {order.total} {template.currency}
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>

            {/* Footer & QR */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 items-end pt-8 border-t border-zinc-100">
                <div>
                    <h4 className="font-bold mb-2 uppercase text-[11px] tracking-widest text-zinc-400">
                        {labels?.qr || "QR Platba"}
                    </h4>
                    <div className="p-3 bg-white border border-zinc-100 rounded-xl inline-block shadow-sm">
                        <QRCodeSVG value={generateSpad()} size={116} />
                    </div>
                </div>
                <div className="sm:text-right text-xs text-zinc-500 space-y-1.5">
                    {template.stampUrl && (
                        <img
                            src={template.stampUrl}
                            alt="Razítko a podpis"
                            className="h-20 w-auto object-contain sm:ml-auto mb-2"
                        />
                    )}
                    {template.footerNote && (
                        <p className="font-bold text-sm text-zinc-700">{template.footerNote}</p>
                    )}
                    {template.registryNote && <p className="leading-relaxed">{template.registryNote}</p>}
                    {template.contactEmail && (
                        <p>
                            {labels?.footer?.contact
                                ? labels.footer.contact.replace("{email}", template.contactEmail)
                                : `V případě dotazů nás kontaktujte na ${template.contactEmail}`}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};

const InvoiceModal: React.FC<InvoiceModalProps> = ({ order, children, templateOverride }) => {
    const { content } = useContent();
    const invoiceRef = useRef<HTMLDivElement>(null);
    const { toast } = useToast();
    const [downloading, setDownloading] = useState(false);
    const { template: loadedTemplate } = useInvoiceTemplate();
    const activeTemplate = templateOverride || loadedTemplate;

    if (!content) return null;
    const t = content.admin.invoices;
    const lang = content?.lang;

    const handlePrint = () => {
        window.print();
    };

    const handleDownload = async () => {
        setDownloading(true);
        try {
            const { data: sess } = await supabase.auth.getSession();
            const token = sess?.session?.access_token;
            const res = await fetch(`/api/generate-invoice?orderId=${encodeURIComponent(order.id)}`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (!res.ok) {
                throw new Error(
                    res.status === 403
                        ? "Nemáte oprávnění k této faktuře."
                        : "Stažení faktury se nezdařilo."
                );
            }
            const blob = await res.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `faktura-${order.id}.pdf`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } catch (e: any) {
            toast({
                title: "Chyba",
                description: e?.message || "Stažení faktury se nezdařilo.",
                variant: "destructive",
            });
        } finally {
            setDownloading(false);
        }
    };

    return (
        <Dialog>
            <DialogTrigger asChild>
                {children || (
                    <Button variant="outline" size="sm" className="gap-2">
                        <FileText className="w-4 h-4" /> {t.actions.open}
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-w-4xl h-[95vh] md:h-auto md:max-h-[92vh] p-0 gap-0 border-none bg-zinc-100 overflow-hidden flex flex-col rounded-t-[2.5rem] md:rounded-[3rem]">
                <DialogTitle className="sr-only">
                    Faktura {order.id}
                </DialogTitle>
                {/* Fixed Toolbar */}
                <div className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-zinc-200 p-4 sm:p-6 flex justify-between items-center no-print shadow-sm">
                    <div className="flex gap-3 flex-1 min-w-0 sm:flex-initial">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handlePrint}
                            className="flex-1 sm:flex-initial h-12 sm:h-10 rounded-xl sm:rounded-lg gap-2 font-black uppercase text-[10px] tracking-widest border-zinc-200 hover:bg-zinc-50"
                        >
                            <Printer className="w-4 h-4" /> {t.actions.print}
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={handleDownload}
                            disabled={downloading}
                            className="flex-1 sm:flex-initial h-12 sm:h-10 rounded-xl sm:rounded-lg gap-2 font-black uppercase text-[10px] tracking-widest border-zinc-200 hover:bg-zinc-50"
                        >
                            <Download className="w-4 h-4" /> {downloading ? "Stahuji..." : t.actions.save}
                        </Button>
                    </div>
                    <DialogClose asChild>
                        <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Zavřít"
                            className="h-12 w-12 sm:h-10 sm:w-10 rounded-xl shrink-0 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-900"
                        >
                            <X className="w-5 h-5" />
                        </Button>
                    </DialogClose>
                </div>

                {/* Invoice Body */}
                <div className="flex-1 overflow-y-auto p-2 sm:p-12 print:p-0 scrollbar-premium bg-zinc-100">
                    <div
                        ref={invoiceRef}
                        className="bg-white shadow-2xl mx-auto p-8 sm:p-14 min-h-[1060px] w-full max-w-[800px] print:shadow-none print:p-0 origin-top transform scale-[0.92] sm:scale-100 mb-8 rounded-[2rem] sm:rounded-none"
                    >
                        <InvoiceDocumentPreview
                            order={order}
                            template={activeTemplate}
                            lang={lang}
                            labels={t}
                        />
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default InvoiceModal;
