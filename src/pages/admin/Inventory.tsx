import { useState } from "react";
import { useInventory, SKU } from "@/context/InventoryContext";
import { useContent } from "@/context/ContentContext";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Minus, History, Edit, Loader2, Zap } from "lucide-react";
import { RestockDialog } from "@/components/admin/RestockDialog";
import { StockHistoryDialog } from "@/components/admin/StockHistoryDialog";
import { ProductEditDialog } from "@/components/admin/ProductEditDialog";
import { Switch } from "@/components/ui/switch";
import { FLAVORS } from "@/config/product-data";
import { BOOSTUP_FLAVORS } from "@/lib/boostup-products";
import { useToast } from "@/hooks/use-toast";

const PACK_SIZES = [3, 12, 21] as const;

const BASE_FLAVOR_IDS = new Set<string>([
    ...BOOSTUP_FLAVORS.map(f => f.id),
    ...FLAVORS.map(f => f.id),
]);
const isBaseFlavor = (sku: string): boolean => BASE_FLAVOR_IDS.has(sku);

const getFlavorLabel = (sku: string, content: any) => {
    const newFlavor = BOOSTUP_FLAVORS.find(f => f.id === sku);
    if (newFlavor) return newFlavor.name;
    if (sku.includes('lemon')) return content?.admin?.inventory?.lemon || "Lemon Rush";
    if (sku.includes('red'))   return content?.admin?.inventory?.red || "Red Dragon";
    if (sku.includes('silky')) return content?.admin?.inventory?.silky || "Silky Breeze";
    return sku;
};

const PackBreakdown = ({ bottles, content }: { bottles: number, content: any }) => (
    <div className="flex flex-wrap gap-2 mt-2">
        {PACK_SIZES.map(size => {
            const count = Math.floor(bottles / size);
            return (
                <div
                    key={size}
                    className={`flex items-center gap-1.5 rounded-xl border transition-all duration-500 ${
                        count > 0
                            ? "bg-admin-canvas/80 border-olive-dark/10 shadow-sm backdrop-blur-sm"
                            : "bg-olive-dark/10 border-transparent opacity-40grayscale"
                    } px-3 py-1.5 hover:scale-105`}
                >
                    <span className="text-[9px] font-black uppercase tracking-[0.15em] text-olive-dark/60">{size}{content?.admin?.dashboard?.unitKs || "ks"}</span>
                    <span className="text-sm font-black text-olive-dark font-display">{count}{content?.admin?.dashboard?.multiplier || "x"}</span>
                </div>
            );
        })}
    </div>
);

const MobileInventoryCard = ({ sku, product, qty, onHistory, onRestock, onQuickRestock, onEdit, content, updateProduct }: { sku: string, product?: any, qty: number, onHistory: () => void, onRestock: () => void, onQuickRestock: () => void, onEdit: () => void, content: any, updateProduct: (sku: string, data: any) => Promise<void> }) => (
    <div className="glass-card rounded-[2.2rem] p-5 sm:p-8 space-y-5 sm:space-y-8 mb-6 border-none animate-in fade-in slide-in-from-bottom-6 min-w-0">
        <div className="flex justify-between items-start gap-4">
            <div className="min-w-0 flex-1">
                <div className="font-mono font-black text-[10px] text-white bg-olive-dark px-2.5 py-1 rounded-lg w-fit mb-2 shadow-xl shadow-olive-dark/10">#{sku}</div>
                <div className="flex flex-col min-w-0">
                    <span className="font-black text-lg text-olive-dark leading-tight uppercase tracking-tight truncate">
                        {product?.name || getFlavorLabel(sku, content)}
                    </span>
                    <span className="text-[10px] text-olive-dark/60 font-black uppercase tracking-widest mt-1">{content?.admin?.dashboard?.salesStatus}</span>
                </div>
            </div>
            <div className={`text-right shrink-0 ${qty < 10 ? "text-terracotta font-black" : "text-olive-dark"}`}>
                <div className="text-3xl font-black font-display leading-none">{qty}</div>
                <div className="text-[10px] font-black uppercase tracking-widest text-olive-dark/60 mt-1">{content?.admin?.inventory?.unit}</div>
            </div>
        </div>

        <div className="flex items-center justify-between p-5 rounded-[2rem] bg-olive-dark/5 border border-olive/5">
            <span className="text-[10px] font-black text-olive-dark/70 uppercase tracking-[0.2em]">{content?.promoCodes?.popupSection?.toggleLabel}</span>
            <Switch
                checked={product?.is_active !== false}
                onCheckedChange={async (checked) => {
                   if (product) await updateProduct(product.sku, { is_active: checked });
                }}
                className="data-[state=checked]:bg-lime shadow-lg shadow-lime/10"
            />
        </div>

        <div className="space-y-4">
            <span className="text-[10px] font-black text-olive-dark/50 uppercase tracking-[0.3em] ml-2">{content?.admin?.inventory?.description}</span>
            <PackBreakdown bottles={qty} content={content} />
        </div>

        <div className="flex gap-2.5 pt-5 border-t border-olive/5">
            <Button
                variant="outline"
                className="h-14 w-14 rounded-2xl border-olive/10 text-olive-dark hover:bg-olive-dark hover:text-white transition-all shrink-0"
                onClick={onHistory}
                aria-label={content?.admin?.inventory?.historyTitle}
            >
                <History className="h-5 w-5" />
            </Button>
            <Button
                variant="outline"
                className="h-14 w-14 rounded-2xl border-olive/10 text-olive-dark hover:bg-olive-dark hover:text-white transition-all shrink-0"
                onClick={onEdit}
                aria-label={content?.admin?.inventory?.editDetails}
            >
                <Edit className="h-5 w-5" />
            </Button>
            <Button
                className="bg-green-600 hover:bg-green-700 text-white h-14 rounded-2xl font-black flex-1 shadow-xl shadow-green-600/20 transition-all text-xs"
                onClick={onQuickRestock}
                aria-label={`Rychlé naskladnění várky (${product?.restock_batch_size ?? 1000} ks)`}
            >
                <Zap className="h-4 w-4 mr-1 inline-block" />
                Várka (+{product?.restock_batch_size ?? 1000})
            </Button>
            <Button
                className="bg-lime hover:bg-lime/80 text-olive-dark h-14 rounded-2xl font-black flex-1 shadow-xl shadow-lime/20 transition-all shrink-0"
                onClick={onRestock}
                aria-label={content?.admin?.inventory?.addStock}
            >
                <Plus className="h-6 w-6" />
            </Button>
        </div>
    </div>
);

const Inventory = () => {
    const { content } = useContent();
    const { toast } = useToast();
    const { stock, products, updateProduct, addMovement, loading } = useInventory();

    // Dialog States
    const [restockData, setRestockData] = useState<{ sku: SKU; mode: "in" | "out" } | null>(null);
    const [historySku, setHistorySku] = useState<SKU | null>(null);
    const [editSku, setEditSku] = useState<SKU | null>(null);

    const handleQuickRestock = async (sku: SKU, product: any) => {
        const batchSize = product?.restock_batch_size ?? 1000;
        try {
            await addMovement(sku, batchSize, 'restock', `Rychlé doskladnění várky (+${batchSize} ks)`);
            toast({
                title: "Várka doskladněna",
                description: `Doskladněno ${batchSize} ks příchutě ${product?.name || sku}.`,
            });
        } catch (error: any) {
            toast({
                title: "Chyba při doskladnění",
                description: error.message,
                variant: "destructive"
            });
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                <Loader2 data-testid="admin-loader" className="w-12 h-12 animate-spin text-olive-dark" />
                <p className="text-olive-dark font-black uppercase tracking-[0.4em] animate-pulse">{content?.admin?.general?.loading || "Načítám inventář..."}</p>
            </div>
        );
    }

    // Show only base flavor SKUs (lemon, red, silky)
    const sortedStock = Object.entries(stock)
        .filter(([sku]) => isBaseFlavor(sku))
        .sort(([skuA], [skuB]) => skuA.localeCompare(skuB));

    return (
        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-6 duration-700">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
                <div>
                    <h2 data-testid="admin-page-title" className="text-3xl sm:text-5xl font-black tracking-tighter text-olive-dark font-display uppercase italic">{content?.admin?.navigation?.inventory}</h2>
                    <div className="flex items-center gap-3 mt-2">
                        <div className="w-2 h-2 rounded-full bg-lime animate-pulse" />
                        <p className="text-[10px] font-black uppercase tracking-[0.4em] text-olive-dark/70 leading-none">{content?.admin?.inventory?.description}</p>
                    </div>
                </div>
            </div>

            {/* Desktop Table Container */}
            <div className="hidden md:block overflow-hidden rounded-[3rem] glass-card border-none shadow-2xl">
                <Table>
                    <TableHeader className="bg-admin-canvas/40 border-b border-olive/5">
                        <TableRow className="hover:bg-transparent border-none">
                            <TableHead className="font-black text-olive-dark uppercase text-[9px] tracking-widest py-3 px-4">{content?.admin?.inventory?.title}</TableHead>
                            <TableHead className="font-black text-olive-dark uppercase text-[9px] tracking-widest py-3 text-right w-[100px]">{content?.admin?.dashboard?.revenueDesc}</TableHead>
                            <TableHead className="font-black text-olive-dark uppercase text-[9px] tracking-widest py-3 pl-4">{content?.admin?.inventory?.unit}</TableHead>
                            <TableHead className="font-black text-olive-dark uppercase text-[9px] tracking-widest py-3 text-center w-[100px]">{content?.admin?.dashboard?.salesStatus}</TableHead>
                            <TableHead className="font-black text-olive-dark uppercase text-[9px] tracking-widest py-3 text-right px-4">{content?.promoCodes?.listSection?.table?.actions}</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {sortedStock.map(([sku, qty]) => {
                            const product = products.find(p => p.sku === sku);
                            return (
                                <TableRow key={sku} className="transition-all duration-300 hover:bg-admin-canvas border-b border-olive/8 group">
                                    <TableCell className="py-4 px-6">
                                        <div className="flex flex-col">
                                            <span className="font-display font-black text-olive-dark text-lg leading-tight uppercase tracking-tight">
                                                {product?.name || getFlavorLabel(sku, content)}
                                            </span>
                                            <span className="font-mono font-black text-[10px] text-white bg-olive-dark px-2 py-0.5 rounded-lg w-fit mt-1.5 shadow-sm">#{sku}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex flex-col items-end">
                                            <span className={`font-display font-black text-3xl tabular-nums leading-none ${qty < 10 ? "text-terracotta" : "text-olive-dark"}`}>
                                                {qty}
                                            </span>
                                            <span className="text-[10px] font-black uppercase tracking-widest text-olive-dark/50 mt-1">{content?.admin?.inventory?.unit}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="pl-8">
                                        <PackBreakdown bottles={qty} content={content} />
                                    </TableCell>
                                    <TableCell className="text-center">
                                        <div className="flex flex-col items-center gap-3">
                                            <Switch
                                                checked={product?.is_active !== false}
                                                onCheckedChange={async (checked) => {
                                                    if (product) await updateProduct(product.sku, { is_active: checked });
                                                }}
                                                className="data-[state=checked]:bg-lime shadow-lg shadow-lime/10"
                                            />
                                            <span className={`text-[9px] font-black uppercase tracking-widest ${product?.is_active !== false ? "text-olive-dark" : "text-olive-dark/60"}`}>
                                                {product?.is_active !== false ? content?.admin?.dashboard?.statusShipped : content?.admin?.dashboard?.statusCancelled}
                                            </span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right px-6">
                                        <div className="flex justify-end gap-2">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => setHistorySku(sku)}
                                                className="h-10 w-10 p-0 rounded-xl border-olive-dark/20 hover:bg-olive-dark hover:text-white hover:border-olive-dark transition-all duration-200 text-olive-dark/70"
                                                title={content?.admin?.inventory?.historyTitle}
                                            >
                                                <History className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-10 w-10 p-0 rounded-xl border-olive-dark/20 hover:bg-olive-dark hover:text-white hover:border-olive-dark transition-all duration-200 text-olive-dark/70"
                                                onClick={() => setEditSku(sku)}
                                                title={content?.admin?.inventory?.editDetails}
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="h-10 w-10 p-0 rounded-xl text-terracotta/60 hover:text-terracotta hover:bg-terracotta/10 transition-all duration-200"
                                                onClick={() => setRestockData({ sku: sku as SKU, mode: "out" })}
                                                title={content?.admin?.inventory?.removeStock}
                                            >
                                                <Minus className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                size="sm"
                                                className="bg-green-600 hover:bg-green-700 text-white h-10 px-4 rounded-xl font-black uppercase text-[10px] tracking-widest shadow-md transition-all duration-200 ml-1 flex items-center gap-1.5"
                                                onClick={() => handleQuickRestock(sku as SKU, product)}
                                                title={`Naskladnit várku (+${product?.restock_batch_size ?? 1000} ks)`}
                                            >
                                                <Zap className="h-3.5 w-3.5" />
                                                Várka (+{product?.restock_batch_size ?? 1000})
                                            </Button>
                                            <Button
                                                size="sm"
                                                className="bg-olive-dark hover:bg-olive text-white h-10 px-5 rounded-xl font-black uppercase text-[10px] tracking-widest shadow-md transition-all duration-200 ml-1"
                                                onClick={() => setRestockData({ sku: sku as SKU, mode: "in" })}
                                                title={content?.admin?.inventory?.addStock}
                                            >
                                                <Plus className="h-3.5 w-3.5 mr-1.5" />
                                                {content?.admin?.inventory?.addStock}
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </div>

            {/* Mobile List Container */}
            <div className="md:hidden space-y-6 px-1">
                {sortedStock.map(([sku, qty]) => (
                    <MobileInventoryCard
                        key={sku}
                        sku={sku}
                        product={products.find(p => p.sku === sku)}
                        qty={qty}
                        onHistory={() => setHistorySku(sku)}
                        onRestock={() => setRestockData({ sku: sku as SKU, mode: "in" })}
                        onQuickRestock={() => {
                            const p = products.find(prod => prod.sku === sku);
                            handleQuickRestock(sku as SKU, p);
                        }}
                        onEdit={() => setEditSku(sku)}
                        content={content}
                        updateProduct={updateProduct}
                    />
                ))}
            </div>

            {/* Dialogs */}
            <RestockDialog
                isOpen={!!restockData}
                onClose={() => setRestockData(null)}
                sku={restockData?.sku || null}
                currentStock={restockData ? stock[restockData.sku] : 0}
                initialMode={restockData?.mode}
            />

            <StockHistoryDialog
                isOpen={!!historySku}
                onClose={() => setHistorySku(null)}
                sku={historySku}
            />

            <ProductEditDialog
                isOpen={!!editSku}
                onClose={() => setEditSku(null)}
                product={editSku ? products.find(p => p.sku === editSku) || null : null}
            />
        </div>
    );
};

export default Inventory;
