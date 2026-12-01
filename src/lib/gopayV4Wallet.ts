import type { GoPayBrowserSDK, GoPayEnvironment } from '@gopaycz/gopay-js-sdk-browser';

export interface GoPayV4SessionPayload {
  mode: 'v4';
  id: string;
  paymentId: string;
  paymentSecret: string;
  shareableKey: string;
  clientId: string;
  environment: GoPayEnvironment;
  gw_url: string;
}

export type GoPayWalletMethod = 'apple_pay' | 'google_pay';

const GOOGLE_PAY_SCRIPT_SRC = 'https://pay.google.com/gp/p/js/pay.js';
const APPLE_PAY_SCRIPT_SRC = 'https://applepay.cdn-apple.com/jsapi/1.latest/apple-pay-sdk.js';

const scriptPromises = new Map<string, Promise<void>>();
let sdkModulePromise: Promise<typeof import('@gopaycz/gopay-js-sdk-browser')> | null = null;

export function loadGoPayBrowserSdkModule() {
  if (!sdkModulePromise) {
    sdkModulePromise = import('@gopaycz/gopay-js-sdk-browser');
  }
  return sdkModulePromise;
}

function loadExternalScript(src: string, crossOrigin?: string): Promise<void> {
  if (typeof document === 'undefined') {
    return Promise.resolve();
  }

  const cached = scriptPromises.get(src);
  if (cached) return cached;

  const existing = document.querySelector<HTMLScriptElement>(`script[src^="${src}"]`);
  if (existing && (src === GOOGLE_PAY_SCRIPT_SRC ? Boolean((window as any).google?.payments?.api?.PaymentsClient) : true)) {
    const resolved = Promise.resolve();
    scriptPromises.set(src, resolved);
    return resolved;
  }

  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    if (crossOrigin) {
      script.crossOrigin = crossOrigin;
    }
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromises.delete(src);
      script.remove();
      reject(new Error(`Nepodařilo se načíst skript peněženky: ${src}`));
    };
    document.head.appendChild(script);
  });

  scriptPromises.set(src, promise);
  return promise;
}

/**
 * Přednačte GoPay v4 Browser SDK i nativní skript Apple Pay / Google Pay
 * už při kliknutí na volbu platební metody v pokladně, aby po kliknutí na
 * "Závazně objednat" vyskočilo platební okno okamžitě bez prodlevy.
 */
export function preloadGoPayWalletResources(method: GoPayWalletMethod): void {
  void loadGoPayBrowserSdkModule();
  if (method === 'google_pay') {
    void loadExternalScript(GOOGLE_PAY_SCRIPT_SRC).catch(() => {});
  } else if (method === 'apple_pay') {
    void loadExternalScript(APPLE_PAY_SCRIPT_SRC, 'anonymous').catch(() => {});
  }
}

export function isGoPayV4Session(data: unknown): data is GoPayV4SessionPayload {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Record<string, unknown>;
  return (
    candidate.mode === 'v4' &&
    typeof candidate.paymentId === 'string' &&
    typeof candidate.paymentSecret === 'string' &&
    typeof candidate.shareableKey === 'string' &&
    typeof candidate.clientId === 'string'
  );
}

export async function createAttachedGoPayBrowserSdk(
  session: GoPayV4SessionPayload
): Promise<GoPayBrowserSDK> {
  const { createGoPayBrowserSDK } = await loadGoPayBrowserSdkModule();
  const sdk = createGoPayBrowserSDK({
    environment: session.environment,
    shareableKey: session.shareableKey,
    clientId: session.clientId,
  });
  await sdk.attachPayment({
    paymentId: session.paymentId,
    paymentSecret: session.paymentSecret,
  });
  return sdk;
}

export type DirectGooglePayOutcome =
  | { outcome: 'succeeded' }
  | { outcome: 'canceled' }
  | { outcome: 'unavailable' }
  | { outcome: 'needs_button'; sdk: GoPayBrowserSDK }
  | { outcome: 'failed'; message?: string };

/**
 * Přímé vyvolání Google Pay okna (`PaymentsClient.loadPaymentData`) v rámci jednoho kliknutí
 * na tlačítko "Závazně objednat" — stejně jako např. na edalnice.gov.cz, bez přesměrování na bránu.
 */
export async function runDirectGooglePayPayment(
  session: GoPayV4SessionPayload,
  callbacks?: { onBefore3DSRedirect?: () => void }
): Promise<DirectGooglePayOutcome> {
  try {
    await loadExternalScript(GOOGLE_PAY_SCRIPT_SRC);
  } catch {
    return { outcome: 'unavailable' };
  }

  const googleGlobal = (window as any).google;
  if (!googleGlobal?.payments?.api?.PaymentsClient) {
    return { outcome: 'unavailable' };
  }

  const sdk = await createAttachedGoPayBrowserSdk(session);
  const info = await sdk.getGooglePayInfo();
  const paymentDataRequest = info.paymentDataRequest ?? {};
  const paymentsClient = new googleGlobal.payments.api.PaymentsClient({
    environment: info.environment ?? (session.environment === 'sandbox' ? 'TEST' : 'PRODUCTION'),
  });

  try {
    const readiness = await paymentsClient.isReadyToPay(paymentDataRequest);
    if (!readiness?.result) {
      return { outcome: 'unavailable' };
    }
  } catch {
    return { outcome: 'unavailable' };
  }

  let paymentData: any;
  try {
    paymentData = await paymentsClient.loadPaymentData(paymentDataRequest);
  } catch (err: any) {
    const statusCode = err?.statusCode;
    const errName = err?.name;
    if (statusCode === 'CANCELED' || errName === 'AbortError') {
      return { outcome: 'canceled' };
    }
    // Pokud prohlížeč po pomalém síťovém spojení vyžaduje čerstvé kliknutí (user activation),
    // otevřeme okamžitě modál s oficiálním Google Pay tlačítkem bez ztráty objednávky.
    if (errName === 'SecurityError' || errName === 'NotAllowedError') {
      return { outcome: 'needs_button', sdk };
    }
    return { outcome: 'needs_button', sdk };
  }

  const rawToken = paymentData?.paymentMethodData?.tokenizationData?.token;
  if (typeof rawToken !== 'string') {
    return { outcome: 'failed', message: 'Google Pay nevrátil platný platební token.' };
  }

  let tokenData: any;
  try {
    tokenData = JSON.parse(rawToken);
  } catch {
    return { outcome: 'failed', message: 'Nepodařilo se zpracovat odpověď Google Pay.' };
  }

  await sdk.chargePayment({
    payment_instrument: {
      payment_instrument: 'PAYMENT_CARD',
      input: {
        input_type: 'GOOGLE_PAY',
        protocolVersion: tokenData.protocolVersion,
        signature: tokenData.signature,
        ...(tokenData.intermediateSigningKey
          ? { intermediateSigningKey: tokenData.intermediateSigningKey }
          : {}),
        signedMessage: tokenData.signedMessage,
      },
    },
  });

  const chargeState = await sdk.awaitChargeState({
    threeDS: { mode: 'redirect' },
    onStateChange: (state) => {
      if (state.state === 'ACTION_REQUIRED' && state.action?.redirect_url) {
        callbacks?.onBefore3DSRedirect?.();
      }
    },
  });

  if (chargeState.state === 'SUCCEEDED') {
    return { outcome: 'succeeded' };
  }

  return {
    outcome: 'failed',
    message: 'Platba přes Google Pay nebyla bankou schválena. Zkuste jinou kartu.',
  };
}
