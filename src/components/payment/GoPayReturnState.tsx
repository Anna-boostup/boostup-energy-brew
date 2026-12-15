import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Clock, CreditCard, Loader2, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/boostup/Logo';
import type { GoPayReturnResult } from '@/lib/gatewayCheckout';
import '@/styles/boostup-home.css';

interface Props {
  result: Exclude<GoPayReturnResult, 'paid'> | 'checking';
  orderNumber: string;
  gwUrl?: string;
}

/** Návrat z GoPay, kdy platba (zatím) neprošla nebo se ověřuje. */
const GoPayReturnState = ({ result, orderNumber, gwUrl }: Props) => {
  const navigate = useNavigate();

  const content = {
    checking: {
      tag: 'Ověřujeme platbu',
      title: 'Ověřujeme platbu',
      text: 'Chvilku strpení, zjišťujeme u platební brány, jak platba dopadla.',
    },
    unpaid: {
      tag: 'Nezaplaceno',
      title: 'Platba neproběhla',
      text: 'Objednávku jste nezaplatili, nic vám nebylo strženo. Platbu můžete dokončit znovu, nebo objednávku upravit v pokladně. Košík máte připravený.',
    },
    cancelled: {
      tag: 'Zrušeno',
      title: 'Platba byla zrušena',
      text: 'Platba nebyla dokončena a objednávku jsme zrušili, nic vám nebylo strženo. Košík máte připravený, objednávku můžete vytvořit znovu.',
    },
    processing: {
      tag: 'Zpracovává se',
      title: 'Platbu zpracováváme',
      text: 'Platba zatím čeká na potvrzení od banky. Jakmile dorazí, pošleme vám potvrzení e-mailem.',
    },
    unknown: {
      tag: 'Stav platby',
      title: 'Stav platby ověřujeme',
      text: 'Výsledek platby se teď nepodařilo ověřit. Pokud jste zaplatili, potvrzení vám přijde e-mailem. Když si nejste jistí, napište nám na info@drinkboostup.cz.',
    },
  }[result];

  const isProblem = result === 'unpaid' || result === 'cancelled';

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
          <span className={`tag ${isProblem ? 'bg-wine text-bu-cream' : 'bg-ember text-black'}`}>{content.tag}</span>
        </div>
      </header>

      <div className="flex-1 flex items-center justify-center px-4 py-8 sm:py-14">
        <section
          data-testid="gopay-return-state"
          data-result={result}
          className="w-full max-w-[560px] min-w-0 rounded-card border-2 border-forest bg-white/90 p-6 text-center shadow-[6px_6px_0_var(--bu-wine)] sm:p-10"
        >
          <div className={`mx-auto flex size-16 items-center justify-center rounded-2xl border-2 border-forest-deep ${isProblem ? 'bg-wine' : 'bg-ember'} text-bu-cream`}>
            {result === 'checking' ? (
              <Loader2 className="size-8 animate-spin" />
            ) : isProblem ? (
              <AlertCircle className="size-8" />
            ) : (
              <Clock className="size-8" />
            )}
          </div>

          <h1 className="mt-5 display-md text-forest">{content.title}</h1>
          <p className="mt-4 text-sm leading-relaxed text-forest-deep/85 sm:text-base">{content.text}</p>

          {orderNumber && (
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-forest" data-sentry-mask>
              Objednávka #{orderNumber}
            </p>
          )}

          {result !== 'checking' && (
            <div className="mt-7 flex flex-col gap-3">
              {result === 'unpaid' && gwUrl && (
                <Button
                  onClick={() => { window.location.href = gwUrl; }}
                  variant="bu-lime"
                  size="lg"
                  className="w-full"
                >
                  <CreditCard className="size-4" />
                  <span>Zaplatit znovu</span>
                </Button>
              )}
              {isProblem && (
                <Button
                  onClick={() => navigate('/checkout')}
                  variant={result === 'unpaid' && gwUrl ? 'outline' : 'bu-lime'}
                  size="lg"
                  className={result === 'unpaid' && gwUrl ? 'w-full !rounded-full border-2 border-forest bg-bu-cream font-bold text-forest hover:bg-forest hover:text-bu-lime' : 'w-full'}
                >
                  <ShoppingBag className="size-4" />
                  <span>Zpět do pokladny</span>
                </Button>
              )}
              <Button
                onClick={() => navigate('/')}
                variant="outline"
                size="lg"
                className="w-full !rounded-full border-2 border-forest bg-bu-cream font-bold text-forest transition-colors hover:bg-forest hover:text-bu-lime"
              >
                <ArrowLeft className="size-4" />
                <span>Zpět na hlavní stránku</span>
              </Button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
};

export default GoPayReturnState;
