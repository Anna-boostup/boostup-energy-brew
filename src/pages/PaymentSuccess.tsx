import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle, ArrowRight, Home, ShoppingBag, CreditCard, Clock, RefreshCw, UserPlus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import PaymentInstructions from '@/components/PaymentInstructions';
import { useCart } from '@/context/CartContext';
import { track } from '@vercel/analytics';
import { useCookieConsent } from '@/context/CookieContext';
import { useSubscriptionDiscount } from '@/hooks/useSubscriptionDiscount';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { useToast } from '@/hooks/use-toast';
import { Logo } from '@/components/boostup/Logo';
import GoPayReturnState from '@/components/payment/GoPayReturnState';
import {
    clearGatewayCheckout,
    fetchGoPayReturnStatus,
    loadGatewayCheckout,
    type GoPayReturnResult,
} from '@/lib/gatewayCheckout';
import '@/styles/boostup-home.css';

const PaymentSuccess = () => {
    const navigate = useNavigate();
    const { clearCart, restoreCart } = useCart();
    const { consent } = useCookieConsent();
    const [searchParams] = useSearchParams();
    const stripeStatus = searchParams.get('redirect_status');
    const urlStatus = searchParams.get('status');
    // If Stripe explicitly returns 'succeeded', we consider it success, same as manual urlStatus
    const status = stripeStatus === 'succeeded' ? 'success' : stripeStatus || urlStatus || 'success';
    const isPending = status === 'pending' || status === 'requires_action' || status === 'requires_payment_method';
    const orderNumber = searchParams.get('orderNumber') || 'BUP-' + Math.random().toString(36).substr(2, 9).toUpperCase();
    const amount = searchParams.get('amount') || '0';
    const isSubscription = searchParams.get('sub') === '1';
    const { pct: subDiscountPct } = useSubscriptionDiscount();
    const { profile } = useAuth();

    // Návrat z GoPay brány (GoPay přidá ?id=<ID platby>): nejdřív ověřit, jestli se opravdu zaplatilo.
    // Zákazník mohl bránu opustit bez zaplacení a pak nesmí vidět poděkování ani přijít o košík.
    const goPayReturnId = searchParams.get('provider') === 'gopay' && urlStatus !== 'paid_test'
        ? searchParams.get('id')
        : null;
    const realOrderNumber = searchParams.get('orderNumber') || '';
    const [goPayCheck, setGoPayCheck] = useState<{ result: GoPayReturnResult | 'checking'; gwUrl?: string }>(
        goPayReturnId ? { result: 'checking' } : { result: 'paid' },
    );
    const isConfirmed = goPayCheck.result === 'paid';

    useEffect(() => {
        if (!goPayReturnId || !realOrderNumber) {
            if (goPayReturnId) setGoPayCheck({ result: 'unknown' });
            return;
        }
        let active = true;
        void fetchGoPayReturnStatus(realOrderNumber, goPayReturnId).then(({ result, gwUrl }) => {
            if (!active) return;
            const snapshot = loadGatewayCheckout();
            const sameOrder = snapshot?.orderNumber === realOrderNumber;
            if (result === 'unpaid' || result === 'cancelled') {
                // Košík vrátit, ať může zákazník objednávku dokončit nebo upravit
                if (sameOrder && snapshot) restoreCart(snapshot.items);
                if (result === 'cancelled') clearGatewayCheckout();
            } else if (result === 'paid' || result === 'processing') {
                if (sameOrder) clearGatewayCheckout();
            }
            setGoPayCheck({ result, gwUrl });
        });
        return () => { active = false; };
    }, [goPayReturnId, realOrderNumber, restoreCart]);

    // Cíl tlačítka „Moje předplatné" podle role / typu účtu.
    // Host bez účtu (null) žádnou správu předplatného nemá → tlačítko skryjeme.
    const subscriptionsPath = !profile
        ? null
        : profile.account_type === 'company'
            ? '/company-account/subscriptions'
            : '/account/subscriptions';

    // U dokončeného předplatného NEODPOČÍTÁVÁME ani nepřesměrováváme — uživatel si má
    // v klidu přečíst další kroky. Odpočet běží jen u běžných objednávek a čekajících plateb.
    const autoRedirect = !isSubscription && isConfirmed;
    const [countdown, setCountdown] = useState(isPending ? 120 : 30);
    const [cancelled, setCancelled] = useState(false);
    const { toast } = useToast();
    const [activationEmail, setActivationEmail] = useState('');
    const [activationBusy, setActivationBusy] = useState(false);
    const [activationSent, setActivationSent] = useState(false);

    // Host bez účtu: pošleme mu na e-mail aktivační (magic) odkaz -> po kliknutí je přihlášený a účet vznikne.
    const sendActivation = async () => {
        const email = activationEmail.trim();
        if (!email) return;
        setActivationBusy(true);
        try {
            const origin = typeof window !== 'undefined' ? window.location.origin : '';
            const { error } = await supabase.auth.signInWithOtp({
                email,
                options: { emailRedirectTo: `${origin}/account/subscriptions` },
            });
            if (error) throw error;
            setActivationSent(true);
        } catch (e: any) {
            toast({ title: 'Nepodařilo se odeslat', description: e?.message || 'Zkuste to prosím znovu.', variant: 'destructive' });
        } finally {
            setActivationBusy(false);
        }
    };

    // Vyčištění košíku + měření konverze (jednorázově po načtení stránky)
    useEffect(() => {
        if (!isConfirmed) return;
        clearCart();
        clearGatewayCheckout();

        if (!isPending) {
            const hasBeenTracked = sessionStorage.getItem(`tracked_${orderNumber}`);
            if (!hasBeenTracked) {
                const numericAmount = parseFloat(amount.replace(/[^0-9.]/g, '')) || 0;

                // Vercel Analytics
                track('purchase', { order_id: orderNumber, value: numericAmount, currency: 'CZK' });

                // Google Analytics 4
                if (typeof window !== 'undefined' && (window as any).gtag) {
                    (window as any).gtag('event', 'purchase', {
                        transaction_id: orderNumber,
                        value: numericAmount,
                        currency: 'CZK',
                        items: [],
                    });
                }

                // Meta Pixel (Facebook)
                if (consent?.marketing && typeof window !== 'undefined' && (window as any).fbq) {
                    (window as any).fbq('track', 'Purchase', {
                        value: numericAmount,
                        currency: 'CZK',
                        content_type: 'product',
                        content_ids: [orderNumber],
                    });
                    console.log('[Meta Pixel] Purchase tracked:', orderNumber, numericAmount);
                }
                sessionStorage.setItem(`tracked_${orderNumber}`, 'true');
            }
        }
    }, [orderNumber, amount, isPending, isConfirmed]);

    // Jakmile uživatel se stránkou začne pracovat (klik, klávesa, scroll, dotyk),
    // automatické přesměrování zrušíme, ať ho nevytrhne z rozečtené stránky.
    useEffect(() => {
        if (!autoRedirect) return;
        const cancel = () => setCancelled(true);
        const opts: AddEventListenerOptions = { passive: true, once: true };
        window.addEventListener('pointerdown', cancel, opts);
        window.addEventListener('keydown', cancel, opts);
        window.addEventListener('wheel', cancel, opts);
        window.addEventListener('touchstart', cancel, opts);
        return () => {
            window.removeEventListener('pointerdown', cancel);
            window.removeEventListener('keydown', cancel);
            window.removeEventListener('wheel', cancel);
            window.removeEventListener('touchstart', cancel);
        };
    }, [autoRedirect]);

    // Odpočet — jen u běžných objednávek / čekajících plateb a dokud ho uživatel nezruší.
    useEffect(() => {
        if (!autoRedirect || cancelled) return;
        const timer = setInterval(() => {
            setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
        }, 1000);
        return () => clearInterval(timer);
    }, [autoRedirect, cancelled]);

    // Přesměrování až po dojetí odpočtu (žádný side-effect uvnitř setState).
    useEffect(() => {
        if (autoRedirect && !cancelled && countdown === 0) {
            navigate('/');
        }
    }, [autoRedirect, cancelled, countdown, navigate]);

    if (goPayCheck.result !== 'paid') {
        return <GoPayReturnState result={goPayCheck.result} orderNumber={realOrderNumber} gwUrl={goPayCheck.gwUrl} />;
    }

    return (
        <main className="boostup-v2 min-h-screen bg-bu-cream text-forest-deep flex flex-col">
            <header className="border-b-2 border-forest bg-bu-cream/95">
                <div className="container mx-auto px-4 max-w-5xl h-[70px] flex items-center justify-between">
                    <button
                        type="button"
                        onClick={() => navigate('/')}
                        aria-label="BoostUp — zpět na úvodní stránku"
                        className="inline-flex items-center focus:outline-none"
                    >
                        <Logo className="h-6 sm:h-7 text-forest" />
                    </button>
                    <span className={`tag ${isPending ? 'bg-ember text-black' : 'bg-bu-lime text-forest-deep'}`}>
                        {isPending ? 'Čeká na úhradu' : 'Objednávka přijata'}
                    </span>
                </div>
            </header>

            <div className="flex-1 flex items-center justify-center px-4 py-8 sm:py-14">
                <motion.div
                    initial={{ scale: 0.94, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', damping: 22 }}
                    className={`bg-white/90 border-2 border-forest-deep rounded-card p-6 sm:p-10 md:p-12 max-w-2xl w-full text-center relative min-w-0 ${
                        isPending ? 'shadow-[8px_8px_0_0_#D56737]' : 'shadow-[8px_8px_0_0_#3A572C]'
                    }`}
                >
                    <div className="space-y-7 sm:space-y-8">
                        <div className="relative inline-block">
                            <motion.div
                                initial={{ scale: 0 }}
                                animate={{ scale: 1 }}
                                transition={{ delay: 0.15, type: 'spring' }}
                                className={`w-20 h-20 rounded-[20px] border-2 border-forest-deep flex items-center justify-center ${
                                    isPending ? 'bg-ember text-bu-cream' : 'bg-bu-lime text-forest-deep'
                                }`}
                            >
                                {isPending ? (
                                    <Clock className="w-10 h-10" />
                                ) : (
                                    <CheckCircle className="w-10 h-10" />
                                )}
                            </motion.div>
                        </div>

                        <div className="space-y-3">
                            <h1 className="display-md sm:text-5xl font-extrabold text-forest leading-[1.18] uppercase">
                                {isPending ? (
                                    <>
                                        ČEKÁME NA{' '}
                                        <span className="inline-block bg-ember text-bu-cream px-[0.32em] pt-[0.22em] pb-[0.1em] leading-none rounded-[14px] border-2 border-forest-deep align-baseline">
                                            PLATBU
                                        </span>
                                    </>
                                ) : isSubscription ? (
                                    <>
                                        DĚKUJEME ZA{' '}
                                        <span className="inline-block bg-bu-lime text-forest-deep px-[0.32em] pt-[0.22em] pb-[0.1em] leading-none rounded-[14px] border-2 border-forest-deep align-baseline">
                                            PŘEDPLATNÉ
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        DĚKUJEME ZA{' '}
                                        <span className="inline-block bg-bu-lime text-forest-deep px-[0.32em] pt-[0.22em] pb-[0.1em] leading-none rounded-[14px] border-2 border-forest-deep align-baseline">
                                            OBJEDNÁVKU
                                        </span>
                                    </>
                                )}
                            </h1>
                            <p className="text-base sm:text-lg text-forest-deep/85 max-w-md mx-auto font-medium leading-relaxed">
                                {isPending
                                    ? 'Vaše objednávka byla přijata. Prosíme o provedení platby podle pokynů níže.'
                                    : isSubscription
                                        ? `Vaše první zásilka je na cestě. Další pak dostanete automaticky a pravidelně — se slevou ${subDiscountPct} % u každé objednávky.`
                                        : 'Vaše platba byla úspěšně přijata. Potvrzení jsme vám právě odeslali na email.'}
                            </p>
                        </div>

                        {isPending && (
                            <PaymentInstructions
                                orderNumber={orderNumber}
                                amount={parseInt(amount)}
                            />
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 text-left sm:text-center">
                            <div className="bg-bu-cream rounded-card p-5 border-2 border-forest overflow-hidden min-w-0" data-sentry-mask>
                                <p className="text-[11px] font-extrabold text-forest uppercase tracking-wider mb-1">
                                    Číslo objednávky
                                </p>
                                <p className="text-lg sm:text-xl font-extrabold text-forest-deep break-all">
                                    #{orderNumber}
                                </p>
                            </div>
                            <div className="bg-bu-cream rounded-card p-5 border-2 border-forest overflow-hidden min-w-0" data-sentry-mask>
                                <p className="text-[11px] font-extrabold text-forest uppercase tracking-wider mb-1">
                                    {isSubscription ? 'Částka za zásilku' : 'Celková částka'}
                                </p>
                                <p className="text-lg sm:text-xl font-extrabold text-forest break-all">
                                    {amount} Kč
                                </p>
                            </div>
                        </div>

                        {isSubscription && !isPending && (
                            <div className="text-left bg-bu-lime/35 border-2 border-forest rounded-card p-5 space-y-2">
                                <div className="flex items-center gap-2 text-forest-deep font-extrabold uppercase text-xs tracking-wider">
                                    <RefreshCw className="w-4 h-4 text-forest" /> Pravidelné předplatné
                                </div>
                                <p className="text-sm text-forest-deep/85 leading-relaxed">
                                    Platbu i dopravu strháváme před každou zásilkou. Termín, dopravu i množství upravíte jednou za kalendářní měsíc (nejpozději 5 dní před odesláním), nebo předplatné kdykoli zrušíte ke konci období.
                                </p>
                            </div>
                        )}

                        {isSubscription && !isPending && !profile && (
                            <div className="text-left bg-bu-cream border-2 border-forest rounded-card p-5 space-y-3">
                                <div className="flex items-center gap-2 text-forest-deep font-extrabold uppercase text-xs tracking-wider">
                                    <UserPlus className="w-4 h-4 text-forest" /> Spravujte předplatné online
                                </div>
                                <p className="text-sm text-forest-deep/80 leading-relaxed">
                                    Se založeným účtem si termín, dopravu i množství upravíte sami a předplatné můžete kdykoli pozastavit. Pošleme vám aktivační odkaz na e-mail.
                                </p>
                                {activationSent ? (
                                    <p className="text-sm font-extrabold text-forest">
                                        Aktivační odkaz jsme poslali na {activationEmail}. Zkontrolujte e-mail a dokončete založení účtu.
                                    </p>
                                ) : (
                                    <div className="flex flex-col sm:flex-row gap-2.5">
                                        <input
                                            type="email"
                                            value={activationEmail}
                                            onChange={(e) => setActivationEmail(e.target.value)}
                                            placeholder="vas@email.cz"
                                            className="flex-1 min-w-0 bg-white border-2 border-forest/40 rounded-full px-4 py-3 font-semibold text-forest-deep outline-none focus:border-forest"
                                        />
                                        <Button
                                            onClick={sendActivation}
                                            disabled={activationBusy || !activationEmail}
                                            variant="bu-lime"
                                            className="h-auto py-3 px-6 uppercase text-xs font-extrabold"
                                        >
                                            {activationBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Aktivovat účet'}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="space-y-5">
                            {(isPending || (autoRedirect && !cancelled)) && (
                                <div className="p-3.5 bg-bu-cream rounded-full border-2 border-forest/35 flex items-center justify-center gap-2.5">
                                    <div className="w-2.5 h-2.5 bg-forest rounded-full animate-pulse shrink-0" />
                                    <p className="text-xs sm:text-sm font-bold text-forest-deep">
                                        {isPending
                                            ? `Tato stránka se zavře za ${Math.floor(countdown / 60)}:${(countdown % 60).toString().padStart(2, '0')}`
                                            : `Automatické přesměrování za ${countdown} sekund`}
                                    </p>
                                </div>
                            )}

                            <div className="flex flex-col sm:flex-row gap-3">
                                <Button
                                    onClick={() => navigate('/')}
                                    variant="outline"
                                    className="flex-1 !rounded-full h-14 font-extrabold uppercase text-xs tracking-wider border-2 border-forest bg-bu-cream text-forest-deep hover:bg-forest hover:text-bu-cream"
                                >
                                    <Home className="w-4 h-4 mr-1.5" />
                                    Domů
                                </Button>
                                {isSubscription ? (
                                    subscriptionsPath && (
                                        <Button
                                            onClick={() => navigate(subscriptionsPath)}
                                            variant="bu-lime"
                                            className="flex-1 h-14 font-extrabold uppercase text-xs tracking-wider"
                                        >
                                            Moje předplatné
                                            <ArrowRight className="w-4 h-4 ml-1.5" />
                                        </Button>
                                    )
                                ) : (
                                    <Button
                                        onClick={() => navigate('/')}
                                        variant="bu-lime"
                                        className="flex-1 h-14 font-extrabold uppercase text-xs tracking-wider"
                                    >
                                        Další nákup
                                        <ArrowRight className="w-4 h-4 ml-1.5" />
                                    </Button>
                                )}
                            </div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </main>
    );
};

export default PaymentSuccess;
