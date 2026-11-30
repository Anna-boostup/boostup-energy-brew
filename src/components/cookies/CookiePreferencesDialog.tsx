import React from 'react';
import { ShieldCheck, BarChart, Settings2, Info } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import '@/styles/boostup-home.css';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";

interface CookiePreferencesDialogProps {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    draftPreferences: {
        analytics: boolean;
        marketing: boolean;
        preferences: boolean;
    };
    setDraftPreferences: (prefs: any) => void;
    handleSaveDraft: () => void;
    handleAcceptAll: () => void;
    handleRejectAll: () => void;
}

export const CookiePreferencesDialog: React.FC<CookiePreferencesDialogProps> = ({
    isOpen,
    onOpenChange,
    draftPreferences,
    setDraftPreferences,
    handleSaveDraft,
    handleAcceptAll,
    handleRejectAll
}) => {
    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent overlayClassName="z-[10000] bg-forest-deep/50" className="boostup-v2 z-[10001] max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-2xl overflow-y-auto !rounded-card border-2 border-forest bg-bu-cream p-5 text-forest-deep shadow-none sm:p-6 [&>button:last-child]:rounded-full [&>button:last-child]:bg-bu-lime [&>button:last-child]:text-forest [&>button:last-child]:opacity-100">
                <DialogHeader className="mb-0 pr-7 text-left">
                    <DialogTitle className="flex items-center gap-3 !leading-tight text-xl text-forest sm:text-2xl">
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-bu-lime text-forest"><Settings2 aria-hidden="true" className="size-5" /></span>
                        Nastavení cookies
                    </DialogTitle>
                    <DialogDescription className="mt-2 text-sm leading-relaxed text-forest-deep sm:text-base">
                        Zde si můžete podrobněji vybrat, ke kterým typům údajů nám dáte přístup. Vaše volba se aplikuje na celý web a platí pro toto zařízení.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-3 py-1">
                    {/* Necessary */}
                    <div className="flex flex-col gap-2 rounded-card border-2 border-forest bg-bu-lime/25 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-forest" />
                                <h4 className="text-base font-bold text-forest">Nezbytné cookies</h4>
                            </div>
                            <div className="rounded-full bg-forest px-3 py-1 text-xs font-semibold text-bu-lime">
                                Vždy aktivní
                            </div>
                        </div>
                        <p className="text-sm leading-relaxed text-forest-deep">
                            Tyto cookies jsou zásadní pro správné fungování webu. Umožňují vám vkládat produkty do košíku, bezpečně se přihlašovat a dokončovat nákupy. Bez nich e-shop nemůže fungovat a nelze je vypnout.
                        </p>
                    </div>

                    {/* Analytics */}
                    <div className="flex flex-col gap-2 rounded-card border-2 border-forest bg-bu-cream p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <BarChart aria-hidden="true" className="size-5 shrink-0 text-forest" />
                                <h4 className="text-base font-bold text-forest">Analytické cookies</h4>
                            </div>
                            <Switch
                                aria-label="Analytické cookies"
                                checked={draftPreferences.analytics}
                                onCheckedChange={(c) => setDraftPreferences({ ...draftPreferences, analytics: c })}
                                className="border-forest data-[state=checked]:bg-bu-lime data-[state=unchecked]:bg-bu-cream [&>span]:bg-forest [&>span]:shadow-none focus-visible:ring-forest focus-visible:ring-offset-bu-cream"
                            />
                        </div>
                        <p className="text-sm leading-relaxed text-forest-deep">
                            Pomáhají nám porozumět, jak návštěvníci používají náš web. Zjišťujeme pomocí nich například počet návštěvníků a zdroje návštěvnosti, díky čemuž můžeme stránky lépe vylepšit a uzpůsobit. Veškerá data jsou shromažďována anonymně.
                        </p>
                    </div>

                    {/* Marketing */}
                    <div className="flex flex-col gap-2 rounded-card border-2 border-forest bg-bu-cream p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Info aria-hidden="true" className="size-5 shrink-0 text-forest" />
                                <h4 className="text-base font-bold text-forest">Marketingové cookies</h4>
                            </div>
                            <Switch
                                aria-label="Marketingové cookies"
                                checked={draftPreferences.marketing}
                                onCheckedChange={(c) => setDraftPreferences({ ...draftPreferences, marketing: c })}
                                className="border-forest data-[state=checked]:bg-bu-lime data-[state=unchecked]:bg-bu-cream [&>span]:bg-forest [&>span]:shadow-none focus-visible:ring-forest focus-visible:ring-offset-bu-cream"
                            />
                        </div>
                        <p className="text-sm leading-relaxed text-forest-deep">
                            Tyto cookies používáme my a naši reklamní partneři (např. Meta, Seznam Sklik) k tomu, abychom vám na internetu zobrazovali relevantní reklamu, která vás skutečně zajímá, a případně měřili úspěšnost našich reklamních kampaní.
                        </p>
                    </div>
                </div>

                <DialogFooter className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:space-x-0">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={handleRejectAll}
                        className="h-auto min-h-11 w-full !rounded-full border-2 border-forest-deep bg-bu-lime px-3 py-2.5 font-semibold text-forest-deep shadow-none hover:bg-forest hover:text-bu-cream focus-visible:ring-forest"
                    >
                        Zamítnout vše
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={handleSaveDraft}
                        className="h-auto min-h-11 w-full !rounded-full border-2 border-forest bg-bu-cream px-3 py-2.5 font-semibold text-forest-deep shadow-none hover:bg-forest hover:text-bu-cream focus-visible:ring-forest"
                    >
                        Uložit výběr
                    </Button>
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={handleAcceptAll}
                        className="h-auto min-h-11 w-full !rounded-full border-2 border-forest-deep bg-bu-lime px-3 py-2.5 font-semibold text-forest-deep shadow-none hover:bg-forest hover:text-bu-cream focus-visible:ring-forest"
                    >
                        Přijmout vše
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
