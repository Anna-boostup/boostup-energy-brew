import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useCookieConsent } from "@/context/CookieContext";
import { Cookie, Settings2 } from "lucide-react";
import { CookiePreferencesDialog } from "./cookies/CookiePreferencesDialog";
import "@/styles/boostup-home.css";

export function CookieBanner() {
    const { hasResponded, acceptAll, rejectAll, savePreferences, consent } = useCookieConsent();
    const [showBanner, setShowBanner] = useState(false);
    const [showDetails, setShowDetails] = useState(false);

    useEffect(() => {
        console.log('CookieContext: hasResponded status:', hasResponded);
    }, [hasResponded]);

    // Draft state for the details modal
    const [draftPreferences, setDraftPreferences] = useState({
        analytics: false,
        marketing: false,
        preferences: false,
    });

    useEffect(() => {
        // Delay showing the banner slightly for a better UX, only if they haven't responded
        const timer = setTimeout(() => {
            if (!hasResponded) {
                setShowBanner(true);
            }
        }, 300);
        return () => clearTimeout(timer);
    }, [hasResponded]);

    // Sync draft state when modal opens
    useEffect(() => {
        if (showDetails) {
            setDraftPreferences({
                analytics: consent?.analytics || false,
                marketing: consent?.marketing || false,
                preferences: consent?.preferences || false,
            });
        }
    }, [showDetails, consent]);

    if (!showBanner || hasResponded) return null;

    const handleAcceptAll = () => {
        acceptAll();
        setShowBanner(false);
    };

    const handleRejectAll = () => {
        rejectAll();
        setShowBanner(false);
    };

    const handleSaveDraft = () => {
        savePreferences({
            necessary: true,
            analytics: draftPreferences.analytics,
            marketing: draftPreferences.marketing,
            preferences: draftPreferences.preferences,
        });
        setShowDetails(false);
        setShowBanner(false);
    };

    return (
        <>
            <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[9999] flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-6">
                <section
                    aria-label="Ochrana soukromí a cookies"
                    className="boostup-v2 pointer-events-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-4xl overflow-y-auto rounded-card border-2 border-forest bg-bu-cream p-5 text-forest-deep sm:p-6"
                >
                    <div className="flex items-center gap-3">
                        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-bu-lime text-forest">
                            <Cookie aria-hidden="true" className="size-6" />
                        </span>
                        <h3 className="!leading-tight text-lg text-forest sm:text-xl">
                            Ochrana soukromí a cookies
                        </h3>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-forest-deep sm:text-base">
                        Na našem webu používáme soubory cookies a podobné technologie.
                        Některé z nich jsou nezbytné pro správné fungování košíku a e-shopu.
                        Jiné nám pomáhají web vylepšovat (analytické cookies) nebo Vám zobrazovat
                        relevantnější nabídky (marketingové cookies). Souhlasíte s jejich použitím?
                    </p>

                    <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
                        <Button
                            type="button"
                            variant="ghost"
                            className="h-auto min-h-11 w-full !rounded-full border-2 border-forest-deep bg-bu-lime px-4 py-2.5 font-semibold text-forest-deep shadow-none hover:bg-forest hover:text-bu-cream focus-visible:ring-forest focus-visible:ring-offset-bu-cream"
                            onClick={handleAcceptAll}
                        >
                            Přijmout vše
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            className="h-auto min-h-11 w-full !rounded-full border-2 border-forest-deep bg-bu-lime px-4 py-2.5 font-semibold text-forest-deep shadow-none hover:bg-forest hover:text-bu-cream focus-visible:ring-forest focus-visible:ring-offset-bu-cream"
                            onClick={handleRejectAll}
                        >
                            Pouze nezbytné
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            className="h-auto min-h-11 w-full !rounded-full border-2 border-forest bg-bu-cream px-4 py-2.5 font-semibold text-forest-deep shadow-none hover:bg-forest hover:text-bu-cream focus-visible:ring-forest focus-visible:ring-offset-bu-cream"
                            onClick={() => setShowDetails(true)}
                        >
                            <Settings2 aria-hidden="true" className="size-4" />
                            Nastavení
                        </Button>
                    </div>
                </section>
            </div>

            <CookiePreferencesDialog
                isOpen={showDetails}
                onOpenChange={setShowDetails}
                draftPreferences={draftPreferences}
                setDraftPreferences={setDraftPreferences}
                handleSaveDraft={handleSaveDraft}
                handleAcceptAll={handleAcceptAll}
                handleRejectAll={handleRejectAll}
            />
        </>
    );
}
