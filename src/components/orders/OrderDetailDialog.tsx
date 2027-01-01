import { DialogContent, DialogHeader, DialogTitle, DialogClose } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Printer, FileText, X, Package, Loader2 } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import { useState, lazy, Suspense, type ReactNode } from "react";
import { useToast } from "@/hooks/use-toast";

import { useInventory } from "@/context/InventoryContext";

const InvoiceModal = lazy(() => import("@/components/admin/InvoiceModal"));
import { useContent } from "@/context/ContentContext";
import { downloadPacketaLabel } from "@/lib/packeta";
import { supabase } from "@/lib/supabase";

export type OrderType = any;

export const OrderDetailDialog = ({ order, actions, isAdmin = false }: { order: any; actions?: ReactNode; isAdmin?: boolean }) => {
    const { content } = useContent();
    const { toast } = useToast();
    const { updateOrderPacketaInfo } = useInventory();
    const [isCreatingPacket, setIsCreatingPacket] = useState(false);
    const bank = content.bankInfo;

    // Helper to safely format currency if formatPrice isn't available or fails
    const formatCurrency = (amount: number) => {
        return (amount || 0).toLocaleString(content.lang === 'en' ? 'en-US' : 'cs-CZ') + ' ' + content.bankInfo.currency;
    };

    const handleCreatePacketaPacket = async () => {
        setIsCreatingPacket(true);
        try {
            const { data: { session } } = await supabase.auth.getSession();
            const packetaRes = await fetch('/api/create-packeta-packet', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    ...(session?.access_token ? { 'Authorization': `Bearer ${session.access_token}` } : {})
                },
                body: JSON.stringify({
                    orderNumber: order.id,
                    firstName: order.delivery_info?.firstName || order.customer?.name?.split(' ')[0],
                    lastName: order.delivery_info?.lastName || order.customer?.name?.split(' ').slice(1).join(' '),
                    email: order.customer?.email || order.customer_email,
                    phone: order.delivery_info?.phone,
                    packetaPointId: order.delivery_info?.packetaPointId,
                    total: order.total
                })
            });

            const packetaData = await packetaRes.json();
            if (packetaRes.ok && packetaData.barcode && packetaData.packetId) {
                // 1. Update Packeta info in DB (this is the only step now)
                await updateOrderPacketaInfo(order.id, packetaData.barcode, packetaData.packetId);

                toast({
                    title: content.admin.orders.detail.packetCreated,
                    description: content.admin.orders.detail.packetCreatedDesc.replace('{barcode}', packetaData.barcode),
                });
            } else {
                throw new Error(packetaData.error || 'Neznámá chyba');
            }
        } catch (e: any) {
            toast({
                title: content.admin.orders.detail.packetError,
                description: e.message,
                variant: "destructive"
            });
        } finally {
            setIsCreatingPacket(false);
        }
    };

    if (!order) return null;

    // Numeric order number for VS (max 10 digits for Czech banks)
    const qrVS = (order.id.replace(/\D/g, '')).slice(-10);

    // Properly URL encode the SPD string
    const spdData = `SPD*1.0*ACC:${bank.iban}*AM:${order.total}.00*CC:CZK*VS:${qrVS}`;
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(spdData)}`;

    return (
        <DialogContent className="max-w-4xl h-[95vh] md:h-auto md:max-h-[90vh] p-0 overflow-hidden flex flex-col [&>button]:hidden">
            {/* Custom Sticky Header Toolbar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 border-b bg-white sticky top-0 z-50 shadow-sm gap-4">
                <div className="flex items-center gap-4 w-full sm:w-auto">
                    <DialogClose asChild>
                        <Button variant="ghost" size="sm" className="h-9 w-9 p-0 hover:bg-slate-100 rounded-full transition-colors shrink-0" aria-label={content.admin.orders.detail.closeLabel}>
                            <X className="h-5 w-5 text-slate-600" />
                        </Button>
                    </DialogClose>
                    <div className="flex flex-col gap-0.5 min-w-0">
                        <DialogTitle className="text-xl font-extrabold tracking-tight text-slate-900 truncate">{content.admin.orders.detail.title} #{order.id.slice(0, 8)}</DialogTitle>
                        <p className="text-xs font-medium text-slate-600 truncate">{new Date(order.date || order.created_at).toLocaleString(content.lang === 'en' ? 'en-US' : 'cs-CZ')}</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    {actions}
                    <Suspense fallback={null}>
                        <InvoiceModal order={order}>
                            <Button variant="outline" size="sm" className="h-9 gap-2 flex-1 sm:flex-initial justify-center">
                                <FileText className="w-4 h-4 shrink-0" />
                                <span className="truncate">{content.admin.orders.detail.invoice}</span>
                            </Button>
                        </InvoiceModal>
                    </Suspense>

                    <Button variant="outline" size="sm" className="h-9 gap-2 flex-1 sm:flex-initial justify-center" onClick={() => window.print()}>
                        <Printer className="w-4 h-4 shrink-0" />
                        <span className="truncate">{content.admin.orders.detail.print}</span>
                    </Button>

                    {isAdmin && order.delivery_info?.deliveryMethod === 'zasilkovna' && (
                        <>
                            {order.packeta_barcode ? (
                                <Button
                                    variant="default"
                                    size="sm"
                                    className="h-9 bg-green-600 hover:bg-green-700 gap-2 flex-1 sm:flex-initial justify-center"
                                    onClick={() => downloadPacketaLabel(order.packeta_packet_id, false).catch(e => toast({ title: 'Chyba', description: e.message, variant: 'destructive' }))}
                                >
                                    <Printer className="w-4 h-4 shrink-0" />
                                    <span className="truncate">{content.admin.orders.detail.label}</span>
                                </Button>
                            ) : (
                                <Button
                                    variant="default"
                                    size="sm"
                                    className="h-9 bg-primary gap-2 flex-1 sm:flex-initial justify-center"
                                    disabled={isCreatingPacket || !order.delivery_info?.packetaPointId}
                                    onClick={handleCreatePacketaPacket}
                                >
                                    {isCreatingPacket ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : <Package className="w-4 h-4 shrink-0" />}
                                    <span className="truncate">{content.admin.orders.detail.createPacket}</span>
                                </Button>
                            )}
                        </>
                    )}
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-premium" id="printable-area">
                {/* Status Badges Row */}
                <div className="flex justify-between items-center border-b pb-4">
                    <div className="space-y-1">
                        <p className="text-sm font-semibold uppercase tracking-wider text-foreground/70">{content.admin.orders.detail.currentStatus}</p>
                    </div>
                    <div className="flex gap-2">
                        <Badge variant={order.status === 'pending' ? 'outline' : 'secondary'} className={`text-xs px-3 py-1 ${order.status !== 'pending' ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100' : ''}`}>
                            {order.status === 'pending' ? content.admin.orders.detail.paymentPending : content.admin.orders.detail.paymentPaid}
                        </Badge>
                        <Badge
                            variant={order.status === 'completed' ? 'default' : order.status === 'shipped' ? 'default' : 'outline'}
                            className={`text-xs px-3 py-1 ${order.status === 'completed' ? 'bg-black text-white hover:bg-black/90' :
                                order.status === 'shipped' ? 'bg-blue-600' :
                                order.status === 'processing' ? 'border-blue-200 text-blue-700 bg-blue-50' :
                                    'border-amber-200 text-amber-700'
                                }`}
                        >
                            {order.status === 'completed' ? content.admin.orders.detail.completedStatus :
                                order.status === 'shipped' ? content.admin.orders.detail.shippedStatus :
                                order.status === 'processing' ? content.admin.orders.detail.processingStatus :
                                    content.admin.orders.detail.pendingStatus}
                        </Badge>
                    </div>
                </div>

                {/* Customer & Delivery */}
                <div className="grid md:grid-cols-2 gap-8 bg-slate-50/50 p-4 rounded-xl border">
                    <div>
                        <h3 className="font-bold text-sm text-slate-500 uppercase mb-3 tracking-tight">{content.admin.orders.detail.customer}</h3>
                        <div className="space-y-1">
                            <p className="font-bold text-lg">{order.delivery_info?.firstName || order.customer?.name} {order.delivery_info?.lastName}</p>
                            <p className="text-primary font-medium">{order.customer?.email || order.customer_email}</p>
                            <p className="text-slate-600">{order.delivery_info?.phone}</p>
                        </div>
                    </div>
                    <div>
                        <h3 className="font-bold text-sm text-slate-500 uppercase mb-3 tracking-tight">{content.admin.orders.detail.deliveryTitle}</h3>
                        <div className="space-y-1">
                            <p className="font-bold">{order.delivery_info?.street}</p>
                            <p>{order.delivery_info?.city}, {order.delivery_info?.zip}</p>
                            <div className="pt-2 flex flex-col gap-1">
                                <p className="text-xs font-semibold text-slate-500">
                                    {content.admin.orders.detail.method}: <span className="text-slate-900">{order.delivery_info?.deliveryMethod === 'zasilkovna' ? content.admin.orders.detail.methodZasilkovna : content.admin.orders.detail.methodCourier}</span>
                                </p>
                                <p className="text-xs font-semibold text-slate-500">
                                    {content.admin.orders.detail.paymentMethodLabel}: <span className="text-slate-900">{order.delivery_info?.paymentMethod === 'transfer' ? content.admin.orders.detail.paymentTransfer : content.admin.orders.detail.paymentCard}</span>
                                </p>
                                {order.packeta_barcode && (
                                    <div className="pt-2 mt-2 border-t border-slate-200">
                                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-tighter mb-1">{content.admin.orders.detail.tracking}</p>
                                        <div className="flex items-center gap-2">
                                            <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs font-bold">{order.packeta_barcode}</code>
                                            <a
                                                href={`https://tracking.packeta.com/cs/?id=${order.packeta_barcode}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-[10px] text-primary hover:underline font-bold"
                                            >
                                                {content.admin.orders.detail.trackLink}
                                            </a>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Items */}
                <div className="border rounded-xl bg-white overflow-hidden shadow-sm">
                    <Table>
                        <TableHeader className="bg-slate-50">
                            <TableRow>
                                <TableHead className="font-bold">{content.admin.orders.detail.table.item}</TableHead>
                                <TableHead className="text-right font-bold w-[100px]">{content.admin.orders.detail.table.qty}</TableHead>
                                <TableHead className="text-right font-bold w-[150px]">{content.admin.orders.detail.table.price}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {order.items && order.items.map((item: any, idx: number) => (
                                <TableRow key={idx}>
                                    <TableCell className="font-medium text-slate-900">
                                        {item.mixConfiguration
                                            ? item.name.replace(
                                                '(MIX)',
                                                `(MIX-${Object.values(item.mixConfiguration).reduce<number>((s, n) => s + (Number(n) || 0), 0)})`
                                              )
                                            : item.name
                                        }
                                    </TableCell>
                                    <TableCell className="text-right text-slate-600 font-bold">{item.quantity}x</TableCell>
                                    <TableCell className="text-right font-bold">{formatCurrency(item.price * item.quantity)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>

                {/* Totals */}
                <div className="flex justify-end pr-4">
                    <div className="w-full md:w-1/3 space-y-3">
                        <div className="flex justify-between text-sm text-slate-600 font-medium">
                            <span>{content.admin.orders.detail.subtotal}:</span>
                            <span>{formatCurrency(order.total - (order.delivery_info?.deliveryMethod === 'zasilkovna' ? 79 : 0))}</span>
                        </div>
                        <div className="flex justify-between text-sm text-slate-600 font-medium">
                            <span>{content.admin.orders.detail.shipping}:</span>
                            <span>{order.delivery_info?.deliveryMethod === 'zasilkovna' ? `79 ${content.bankInfo.currency}` : content.admin.orders.detail.free}</span>
                        </div>
                        <div className="flex justify-between font-bold text-xl pt-3 border-t-2 border-slate-900 text-slate-900">
                            <span>{content.admin.orders.detail.totalLabel}:</span>
                            <span>{formatCurrency(order.total)}</span>
                        </div>
                    </div>
                </div>

                {/* QR Payment (only for transfer) */}
                {order.delivery_info?.paymentMethod === 'transfer' && (
                    <div className="bg-slate-900 text-white p-6 rounded-2xl flex flex-col md:flex-row gap-8 items-center">
                        <div className="bg-white p-3 rounded-xl shrink-0">
                            <img
                                src={qrUrl}
                                alt="QR Platba"
                                className="w-32 h-32"
                            />
                        </div>
                        <div className="space-y-3 flex-1">
                            <div className="inline-block px-3 py-1 bg-white/10 rounded-full text-[10px] font-bold tracking-widest uppercase">{content.admin.orders.detail.qrTitle}</div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-slate-400 text-xs font-bold uppercase mb-1">{content.admin.orders.detail.account}</p>
                                    <p className="font-mono text-lg font-bold">{bank.accountNumber}/{bank.bankCode}</p>
                                </div>
                                <div>
                                    <p className="text-slate-400 text-xs font-bold uppercase mb-1">{content.admin.orders.detail.vs}</p>
                                    <p className="font-mono text-lg font-bold">{qrVS}</p>
                                </div>
                            </div>
                            <div>
                                <p className="text-slate-400 text-xs font-bold uppercase mb-1">{content.admin.orders.detail.bank}</p>
                                <p className="font-bold">{bank.bankName}</p>
                            </div>
                            <p className="text-slate-400 text-xs italic">{content.admin.orders.detail.qrInstruction}</p>
                        </div>
                    </div>
                )}
            </div>
        </DialogContent>
    );
};
