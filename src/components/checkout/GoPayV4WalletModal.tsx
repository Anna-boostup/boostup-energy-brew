import { useEffect, useRef, useState } from 'react';
import type { GoPayBrowserSDK, LoadingState, WalletButtonController } from '@gopaycz/gopay-js-sdk-browser';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, ExternalLink, Loader2, Lock, X } from 'lucide-react';
import {
  createAttachedGoPayBrowserSdk,
  type GoPayV4SessionPayload,
  type GoPayWalletMethod,
} from '@/lib/gopayV4Wallet';

interface GoPayV4WalletModalProps {
  isOpen: boolean;
  walletMethod: GoPayWalletMethod;
  session: GoPayV4SessionPayload | null;
  preAttachedSdk?: GoPayBrowserSDK | null;
  orderNumber: string;
  formattedAmount: string;
  onSuccess: () => void;
  onBefore3DSRedirect: () => void;
  onFallbackRedirect: (gwUrl: string) => void;
  onClose: () => void;
}

export const GoPayV4WalletModal = ({
  isOpen,
  walletMethod,
  session,
  preAttachedSdk,
  orderNumber,
  formattedAmount,
  onSuccess,
  onBefore3DSRedirect,
  onFallbackRedirect,
  onClose,
}: GoPayV4WalletModalProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loadingState, setLoadingState] = useState<LoadingState | 'mounting'>('mounting');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'auto';
    }
    return () => {
      document.body.style.overflow = 'auto';
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !session || !containerRef.current) return;

    let cancelled = false;
    let unavailableHandled = false;
    let controller: WalletButtonController | null = null;

    setErrorMessage(null);
    setLoadingState('mounting');

    const mountWallet = async () => {
      try {
        const sdk = preAttachedSdk ?? (await createAttachedGoPayBrowserSdk(session));
        if (cancelled || !containerRef.current) return;

        const sharedOptions = {
          theme: { submitBackgroundColor: '#3A572C' },
          threeDS: { mode: 'redirect' as const },
          awaitOptions: {
            onStateChange: (state: { state: string; action?: { redirect_url?: string } }) => {
              if (state.state === 'ACTION_REQUIRED' && state.action?.redirect_url) {
                onBefore3DSRedirect();
              }
            },
          },
          onLoadingStateChange: (nextState: LoadingState) => {
            if (!cancelled) setLoadingState(nextState);
          },
          onUnavailable: () => {
            unavailableHandled = true;
            if (!cancelled && session.gw_url) {
              onFallbackRedirect(session.gw_url);
            }
          },
          onCancel: () => {
            if (!cancelled) setLoadingState('idle');
          },
        };

        controller =
          walletMethod === 'apple_pay'
            ? await sdk.mountApplePayButton(containerRef.current, {
                ...sharedOptions,
                appleButtonOptions: {
                  buttonstyle: 'black',
                  type: 'buy',
                  locale: 'cs-CZ',
                },
              })
            : await sdk.mountGooglePayButton(containerRef.current, {
                ...sharedOptions,
                googleButtonOptions: {
                  buttonColor: 'black',
                  buttonType: 'pay',
                  buttonSizeMode: 'fill',
                  buttonLocale: 'cs',
                },
              });

        if (cancelled) {
          controller.unmount();
          return;
        }

        setLoadingState('idle');

        const chargeState = await controller.result;
        if (cancelled) return;

        if (chargeState.state === 'SUCCEEDED') {
          onSuccess();
          return;
        }

        setErrorMessage('Platba nebyla bankou schválena. Zkuste jinou kartu nebo přejděte na platební bránu.');
      } catch (err: any) {
        if (cancelled || unavailableHandled) return;
        const msg = typeof err?.message === 'string' ? err.message : '';
        if (msg.includes('unmounted')) return;
        setErrorMessage('Nepodařilo se dokončit platbu peněženkou. Můžete pokračovat přes bránu GoPay.');
        setLoadingState('idle');
      }
    };

    void mountWallet();

    return () => {
      cancelled = true;
      controller?.unmount();
    };
  }, [isOpen, session, walletMethod, preAttachedSdk]);

  if (!isOpen || !session) return null;

  const walletLabel = walletMethod === 'apple_pay' ? 'Apple Pay' : 'Google Pay';

  return (
    <AnimatePresence>
      <div className="boostup-v2 fixed inset-0 z-50 flex items-center justify-center bg-forest-deep/70 px-4 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0"
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          role="dialog"
          aria-modal="true"
          aria-label={`Potvrzení platby ${walletLabel}`}
          className="relative z-10 w-full max-w-md overflow-hidden rounded-card border-2 border-forest-deep bg-bu-cream shadow-[8px_8px_0_0_#DEE16B]"
        >
          <div className="flex items-center justify-between border-b-2 border-forest bg-forest-deep p-5 text-bu-cream">
            <div>
              <h2 className="text-lg font-extrabold uppercase text-bu-cream">
                Rychlá platba · {walletLabel}
              </h2>
              <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-bu-lime">
                Objednávka #{orderNumber}
              </p>
            </div>
            <button
              type="button"
              aria-label="Zavřít okno platby"
              onClick={onClose}
              className="rounded-full p-2 text-bu-cream transition-colors hover:bg-forest"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            <div className="flex items-center justify-between rounded-[14px] border-2 border-forest bg-white p-4">
              <span className="text-xs font-extrabold uppercase tracking-wider text-forest">
                K úhradě
              </span>
              <span className="text-2xl font-extrabold text-forest-deep">{formattedAmount}</span>
            </div>

            <div className="relative min-h-[52px]">
              <div
                ref={containerRef}
                data-testid="gopay-v4-wallet-button-container"
                className="w-full [&_apple-pay-button]:h-12 [&_apple-pay-button]:w-full [&_button]:h-12 [&_button]:w-full"
              />
              {loadingState === 'mounting' && !errorMessage && (
                <div className="flex h-12 items-center justify-center gap-2 rounded-[12px] border border-forest/20 bg-white/80 text-sm font-semibold text-forest-deep">
                  <Loader2 className="size-4 animate-spin text-forest" />
                  <span>Připravuji {walletLabel}…</span>
                </div>
              )}
            </div>

            {errorMessage && (
              <div className="space-y-3 rounded-[12px] border border-destructive/30 bg-destructive/5 p-3.5 text-sm text-destructive">
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
                {session.gw_url && (
                  <button
                    type="button"
                    onClick={() => onFallbackRedirect(session.gw_url)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-[10px] bg-forest px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-bu-cream transition-colors hover:bg-forest-deep"
                  >
                    <span>Dokončit přes platební bránu GoPay</span>
                    <ExternalLink className="size-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-center gap-1.5 border-t-2 border-forest/20 bg-forest/10 p-3.5 text-center text-xs font-semibold text-forest-deep/80">
            <Lock className="size-3.5 shrink-0" />
            <span>Šifrovaná přímá platba přes GoPay API v4 bez přesměrování.</span>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
