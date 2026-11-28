import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { AlertCircle, ArrowLeft, RefreshCw, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/boostup/Logo';
import '@/styles/boostup-home.css';

const PaymentError = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const errorMessage = searchParams.get('message') || 'Při zpracování platby došlo k neočekávané chybě.';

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
                    <span className="tag bg-wine text-bu-cream">Chyba platby</span>
                </div>
            </header>

            <div className="flex-1 flex items-center justify-center px-4 py-8 sm:py-14">
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="bg-white/90 border-2 border-forest-deep rounded-card p-6 sm:p-10 md:p-12 max-w-xl w-full text-center shadow-[8px_8px_0_0_#74172D] min-w-0"
                >
                    <div className="space-y-7">
                        <div className="w-20 h-20 bg-wine rounded-[20px] border-2 border-forest-deep flex items-center justify-center mx-auto text-bu-cream">
                            <AlertCircle className="w-10 h-10" />
                        </div>

                        <div className="space-y-4">
                            <h1 className="display-md sm:text-5xl font-extrabold text-forest leading-[1.18] uppercase">
                                PLATBA{' '}
                                <span className="inline-block bg-wine text-bu-cream px-[0.32em] pt-[0.22em] pb-[0.1em] leading-none rounded-[14px] border-2 border-forest-deep align-baseline">
                                    NEPROŠLA
                                </span>
                            </h1>
                            <div className="p-4 bg-wine/10 rounded-[16px] border-2 border-wine/30 text-wine">
                                <p className="font-bold text-sm sm:text-base break-words">{errorMessage}</p>
                            </div>
                        </div>

                        <p className="text-forest-deep/85 text-sm sm:text-base font-medium leading-relaxed">
                            Zkuste to prosím znovu nebo zvolte jinou platební metodu. Pokud se problém opakuje, kontaktujte naši podporu.
                        </p>

                        <div className="flex flex-col gap-3">
                            <Button
                                onClick={() => navigate('/checkout')}
                                variant="bu-lime"
                                className="h-14 font-extrabold uppercase text-xs sm:text-sm tracking-wider"
                            >
                                <RefreshCw className="w-4 h-4 mr-2" />
                                Zkusit znovu
                            </Button>
                            <Button
                                onClick={() => navigate('/')}
                                variant="outline"
                                className="!rounded-full h-14 font-extrabold uppercase text-xs sm:text-sm tracking-wider border-2 border-forest bg-bu-cream text-forest-deep hover:bg-forest hover:text-bu-cream"
                            >
                                <ArrowLeft className="w-4 h-4 mr-2" />
                                Zpět na hlavní stránku
                            </Button>
                            <a
                                href="mailto:info@drinkboostup.cz"
                                className="inline-flex items-center justify-center gap-2 py-2.5 text-xs font-extrabold uppercase tracking-wider text-forest hover:text-ember transition-colors"
                            >
                                <MessageSquare className="w-4 h-4" />
                                Kontaktovat podporu
                            </a>
                        </div>
                    </div>
                </motion.div>
            </div>
        </main>
    );
};

export default PaymentError;
