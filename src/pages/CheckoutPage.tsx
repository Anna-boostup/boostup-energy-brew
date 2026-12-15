import React, { useState, useEffect, useRef, useTransition, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { useCart } from '@/context/CartContext';
import { useShippingCountries } from '@/hooks/useShippingCountries';
import {
  convertPrice,
  formatMoney,
  getShippingCost,
  findCountry,
  bottlesInCart,
  DEFAULT_SHIPPING_COUNTRIES,
  type DeliveryMethodId,
} from '@/config/shipping';
import { useInventory, Order, PromoCodeUnavailableError } from '@/context/InventoryContext';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CreditCard,
  FileText,
  Landmark,
  Loader2,
  MapPin,
  Package,
  Search,
  Tag,
  Truck,
  User as UserIcon,
  UserPlus,
  AlertCircle,
  X,
} from 'lucide-react';
import { Checkbox } from "@/components/ui/checkbox";
import { useSubscriptionDiscount } from "@/hooks/useSubscriptionDiscount";
import { Label } from "@/components/ui/label";
import { Button } from '@/components/ui/button';
import PacketaWidget from '@/components/PacketaWidget';
import { useToast } from '@/hooks/use-toast';
import type { GoPayBrowserSDK } from '@gopaycz/gopay-js-sdk-browser';
import { StripePaymentModal } from '@/components/stripe/StripePaymentModal';
import { GoPayV4WalletModal } from '@/components/checkout/GoPayV4WalletModal';
import {
  isGoPayV4Session,
  preloadGoPayWalletResources,
  runDirectGooglePayPayment,
  type GoPayV4SessionPayload,
  type GoPayWalletMethod,
} from '@/lib/gopayV4Wallet';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import StripeExpressButtons from '@/components/stripe/StripeExpressButtons';
import { Logo } from '@/components/boostup/Logo';
import { CartLineCard, FreeShippingBar } from '@/components/boostup/CartDrawer';
import { useContent } from '@/context/ContentContext';
import { trackBeginCheckout } from '@/lib/analytics';
import {
  abandonGatewayOrder,
  clearGatewayCheckout,
  fetchGoPayReturnStatus,
  loadGatewayCheckout,
  saveGatewayCheckout,
  type GatewayCheckoutSnapshot,
} from '@/lib/gatewayCheckout';
import { cn } from '@/lib/utils';
import '@/styles/boostup-home.css';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '');

const KNOWN_FLAVOR_KEYS = ['ginger', 'apple', 'currant', 'berry', 'lemon', 'red', 'silky'] as const;

const resolveFlavorKey = (raw?: string | null): string | null => {
  if (!raw) return null;
  const lower = raw.trim().toLowerCase();
  if (!lower || lower === 'mix') return null;
  const known = KNOWN_FLAVOR_KEYS.find(k => lower.includes(k));
  if (known) return known;
  // Podpora libovolné nové příchutě přidané v CRM (např. "mango-vibe")
  if (/^[a-z0-9-]+$/.test(lower)) return lower;
  return null;
};

// ---- Email Helper — calls our Vercel serverless function (avoids CORS) ----
const sendOrderConfirmationEmail = async (
  to: string,
  orderNumber: string,
  customerName: string,
  items: { name: string; quantity: number; price: number; mixConfiguration?: any }[],
  total: number
) => {
  try {
    await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to, orderNumber, customerName, items, total })
    });
  } catch (e) {
    console.warn('Email send failed (non-critical):', e);
  }
};

function Panel({
  icon: Icon,
  title,
  aside,
  children,
}: {
  icon: typeof UserIcon;
  title: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-card border-2 border-forest bg-bu-cream p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="title-card flex items-center gap-3 text-forest">
          <Icon className="size-5 shrink-0" />
          <span>{title}</span>
        </h2>
        {aside}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Choice({
  active,
  onClick,
  icon: Icon,
  title,
  note,
  testId,
}: {
  active: boolean;
  onClick: () => void;
  icon: typeof UserIcon;
  title: string;
  note: string;
  testId?: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex min-w-0 items-start gap-3 rounded-card border-2 p-4 text-left transition-colors",
        active
          ? "border-forest border-primary bg-forest/10"
          : "border-forest/20 hover:border-forest/50"
      )}
    >
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-full transition-colors",
          active ? "bg-forest text-bu-lime" : "bg-bu-lime/50 text-forest"
        )}
      >
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-base font-bold text-forest">{title}</span>
        <span className="mt-0.5 block break-words text-sm text-forest-deep/75">{note}</span>
      </span>
      {active && <Check className="ml-auto size-5 shrink-0 text-forest" />}
    </button>
  );
}

const CheckoutPage = () => {
  const { content } = useContent();
  const isSalesEnabled = content.isSalesEnabled !== false;
  const {
    cart,
    cartTotal,
    discountAmount,
    appliedPromoCode,
    applyPromoCode,
    removePromoCode,
    clearCart,
    restoreCart,
  } = useCart();
  const hasSubscription = cart.some(item => item.subscriptionInterval);
  const { addOrder, decrementStock, getStock, products } = useInventory();
  const { user } = useAuth();
  const { pct: subDiscountPct } = useSubscriptionDiscount();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [promoInput, setPromoInput] = useState("");
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState<any>(null);

  // Payment States
  const [, setIsRedirecting] = useState(false);
  // Odchod na platební bránu: místo prázdného košíku ukázat „Přesměrováváme…“
  const [isLeavingToGateway, setIsLeavingToGateway] = useState(false);

  // Zákazník se vrátil z brány bez zaplacení (tlačítko Zpět, zrušený Stripe):
  // obnovit košík, se kterým odešel. Zaplacenou objednávku nikdy neobnovovat.
  const cartRef = useRef(cart);
  cartRef.current = cart;
  // Nezaplacená objednávka, ke které se zákazník vrátil z brány: bez změn ji zaplatí
  // pod stejným číslem, po změně vznikne nová a tahle se stornuje.
  const previousGatewayOrderRef = useRef<{ orderNumber: string; paymentId: string } | null>(null);
  const restoreCartAfterGateway = async () => {
    const snapshot = loadGatewayCheckout();
    if (!snapshot) return;

    let restore = false;
    if (snapshot.provider === 'stripe') {
      const params = new URLSearchParams(window.location.search);
      restore = params.get('payment') === 'cancelled' && params.get('orderNumber') === snapshot.orderNumber;
      if (restore) clearGatewayCheckout();
    } else if (snapshot.paymentId) {
      const { result } = await fetchGoPayReturnStatus(snapshot.orderNumber, snapshot.paymentId);
      if (result === 'paid' || result === 'processing' || result === 'cancelled') clearGatewayCheckout();
      if (result === 'unpaid') {
        previousGatewayOrderRef.current = { orderNumber: snapshot.orderNumber, paymentId: snapshot.paymentId };
        if (snapshot.order && snapshot.signature) {
          reusableOrderRef.current = { order: snapshot.order, signature: snapshot.signature };
        }
      }
      restore = result === 'unpaid' || result === 'cancelled';
    }
    if (!restore || cartRef.current.length > 0) return;

    restoreCart(snapshot.items);
    toast({
      title: 'Platba nebyla dokončena',
      description: 'Košík jsme vám obnovili, objednávku můžete dokončit znovu.',
    });
  };

  useEffect(() => {
    void restoreCartAfterGateway();
    // Návrat tlačítkem Zpět z brány (bfcache) nesmí nechat stránku viset na přesměrování
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setIsLeavingToGateway(false);
      void restoreCartAfterGateway();
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);
  const [pendingOrder, setPendingOrder] = useState<Order | null>(null);
  const [clientSecret] = useState<string | null>(null);
  const [isStripeModalOpen, setIsStripeModalOpen] = useState(false);
  const [gopayWalletSession, setGopayWalletSession] = useState<GoPayV4SessionPayload | null>(null);
  const [gopayPreAttachedSdk, setGopayPreAttachedSdk] = useState<GoPayBrowserSDK | null>(null);
  const [isGopayWalletModalOpen, setIsGopayWalletModalOpen] = useState(false);
  const reusableOrderRef = useRef<{
    order: Order;
    signature: string;
    v4Session?: GoPayV4SessionPayload;
  } | null>(null);
  const [, startTransition] = useTransition();

  // Billing Address State
  const [billingSameAsDelivery, setBillingSameAsDelivery] = useState(true);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '+420 ',
    street: '',
    houseNumber: '',
    city: '',
    zip: '',
    isCompany: false,
    companyName: '',
    ico: '',
    dic: '',
    billingStreet: '',
    billingHouseNumber: '',
    billingCity: '',
    billingZip: '',
    // Žádná výchozí doprava: zákazník ji musí vybrat sám.
    deliveryMethod: '',
    packetaPointId: '',
    paymentMethod: '',
    subMethod: '',
    createAccount: false,
    password: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isFetchingAres, setIsFetchingAres] = useState(false);
  const lastAutoLookedUpIco = useRef<string>('');

  const handleFetchAres = async (icoInput: string, manual = true) => {
    const cleaned = icoInput.replace(/\s+/g, '');
    if (!/^\d{6,8}$/.test(cleaned)) {
      if (manual) {
        toast({
          title: 'Zadejte platné IČO',
          description: 'IČO musí obsahovat 6 až 8 číslic.',
          variant: 'destructive',
        });
      }
      return;
    }

    setIsFetchingAres(true);
    try {
      const res = await fetch(`/api/ares?ico=${encodeURIComponent(cleaned)}`);
      const data = await res.json();
      if (!res.ok) {
        if (manual) {
          toast({
            title: 'Subjekt nenalezen v ARES',
            description: data?.error || 'Zkontrolujte prosím zadané IČO.',
            variant: 'destructive',
          });
        }
        return;
      }

      setFormData((prev) => {
        const next = { ...prev };
        next.ico = data.ico || cleaned;
        if (manual || !prev.companyName.trim()) {
          next.companyName = data.companyName || prev.companyName;
        }
        if (manual ? Boolean(data.dic) : !prev.dic.trim() && Boolean(data.dic)) {
          next.dic = data.dic;
        }

        if (billingSameAsDelivery) {
          if (manual || !prev.street.trim()) next.street = data.street || prev.street;
          if (manual || !prev.houseNumber.trim()) next.houseNumber = data.houseNumber || prev.houseNumber;
          if (manual || !prev.city.trim()) next.city = data.city || prev.city;
          if (manual || !prev.zip.trim()) next.zip = data.zip || prev.zip;
        } else {
          if (manual || !prev.billingStreet.trim()) next.billingStreet = data.street || prev.billingStreet;
          if (manual || !prev.billingHouseNumber.trim()) next.billingHouseNumber = data.houseNumber || prev.billingHouseNumber;
          if (manual || !prev.billingCity.trim()) next.billingCity = data.city || prev.billingCity;
          if (manual || !prev.billingZip.trim()) next.billingZip = data.zip || prev.billingZip;
        }
        return next;
      });

      setErrors((prev) => {
        const next = { ...prev };
        delete next.companyName;
        delete next.ico;
        if (billingSameAsDelivery) {
          delete next.street;
          delete next.houseNumber;
          delete next.city;
          delete next.zip;
        } else {
          delete next.billingHouseNumber;
          delete next.billingCity;
          delete next.billingZip;
        }
        return next;
      });

      toast({
        title: 'Údaje načteny z ARES',
        description: data.companyName ? `Subjekt: ${data.companyName}` : 'Firemní údaje byly doplněny.',
      });
    } catch {
      if (manual) {
        toast({
          title: 'Chyba spojení s ARES',
          description: 'Nepodařilo se načíst údaje z registru ARES.',
          variant: 'destructive',
        });
      }
    } finally {
      setIsFetchingAres(false);
    }
  };

  useEffect(() => {
    if (!formData.isCompany) return;
    const cleaned = formData.ico.replace(/\s+/g, '');
    if (/^\d{8}$/.test(cleaned) && lastAutoLookedUpIco.current !== cleaned) {
      lastAutoLookedUpIco.current = cleaned;
      const timer = setTimeout(() => {
        void handleFetchAres(cleaned, false);
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [formData.isCompany, formData.ico]);

  // U předplatného předzaškrtneme založení účtu (host to může odškrtnout).
  const accountDefaulted = useRef(false);
  useEffect(() => {
    if (hasSubscription && !user && !accountDefaulted.current) {
      accountDefaulted.current = true;
      setFormData(prev => (prev.createAccount ? prev : { ...prev, createAccount: true }));
    }
  }, [hasSubscription, user]);

  // --- Doručovací země a měna ---
  const { enabledCountries } = useShippingCountries();
  const [deliveryCountry, setDeliveryCountry] = useState<string>('CZ');
  const activeCountries = enabledCountries.length > 0 ? enabledCountries : DEFAULT_SHIPPING_COUNTRIES.filter(c => c.enabled);
  const selectedCountry = findCountry(activeCountries, deliveryCountry) || activeCountries[0] || DEFAULT_SHIPPING_COUNTRIES[0];
  const convertedSubtotal = convertPrice(cartTotal, selectedCountry);
  const totalBottles = bottlesInCart(cart);
  const freeByRule = cart.some(item => item.pack === 21);
  const shippingCostCurrency = getShippingCost(
    selectedCountry,
    formData.deliveryMethod as DeliveryMethodId,
    totalBottles,
    convertedSubtotal,
    freeByRule
  );
  const orderTotalCurrency = convertedSubtotal + shippingCostCurrency;
  const shippingCostCzk = selectedCountry.rate > 0 ? Math.round(shippingCostCurrency / selectedCountry.rate) : shippingCostCurrency;

  useEffect(() => {
    const avail = (['personal', 'zasilkovna', 'courier'] as DeliveryMethodId[]).filter(
      m => selectedCountry.methods[m] !== undefined && selectedCountry.methods[m] !== null
    );
    // Po změně země zrušit nedostupnou volbu, ale nikdy nevybírat dopravu za zákazníka.
    if (formData.deliveryMethod && !avail.includes(formData.deliveryMethod as DeliveryMethodId)) {
      setFormData(prev => ({ ...prev, deliveryMethod: '', packetaPointId: '' }));
    }
  }, [deliveryCountry, formData.deliveryMethod, selectedCountry.methods]);

  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'Pokladna | BoostUp';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  useEffect(() => {
    if (cart.length > 0) {
      const items = cart.map(item => ({
        item_id: item.id,
        item_name: item.name,
        price: item.price,
        quantity: item.quantity,
        item_category: 'Energy Brew'
      }));
      trackBeginCheckout(items, cartTotal);
    }
  }, [cart.length]);

  // Pre-fill data from profile
  useEffect(() => {
    if (!user) return;

    if (user.email && !formData.email) {
      setFormData(prev => ({ ...prev, email: user.email || '' }));
    }

    const fetchProfile = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (!error && data) {
        const names = (data.full_name || '').split(' ');
        const firstName = names[0] || '';
        const lastName = names.slice(1).join(' ') || '';

        const addr = data.address || {};
        const delivery = addr.delivery || {};
        const billing = addr.billing || {};

        setFormData(prev => ({
          ...prev,
          firstName: firstName || prev.firstName,
          lastName: lastName || prev.lastName,
          email: data.email || user.email || prev.email,
          phone: delivery.phone || prev.phone,
          street: delivery.street || prev.street,
          houseNumber: delivery.houseNumber || prev.houseNumber,
          city: delivery.city || prev.city,
          zip: delivery.zip || prev.zip,
          isCompany: billing.isCompany === true || data.account_type === 'company' || prev.isCompany,
          companyName: billing.company || prev.companyName,
          ico: billing.ico || prev.ico,
          dic: billing.dic || prev.dic,
          billingStreet: billing.street || prev.billingStreet,
          billingHouseNumber: billing.houseNumber || prev.billingHouseNumber,
          billingCity: billing.city || prev.billingCity,
          billingZip: billing.zip || prev.billingZip
        }));

        if (billing.isSame !== undefined) {
          setBillingSameAsDelivery(billing.isSame);
        }
      }
    };

    void fetchProfile();
  }, [user]);

  // Sync abandoned cart
  useEffect(() => {
    if (!formData.email || !formData.email.includes('@') || cart.length === 0) return;

    const syncCart = async () => {
      try {
        await fetch('/api/abandoned-cart', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: formData.email,
            cart,
            total: cartTotal,
            action: 'upsert'
          })
        });
      } catch (e) {
        console.warn('Abandoned cart sync failed:', e);
      }
    };

    const debounceId = setTimeout(syncCart, 2000);
    return () => clearTimeout(debounceId);
  }, [formData.email, cart, cartTotal]);

  const handleApplyPromo = async () => {
    const trimmed = promoInput.trim();
    if (!trimmed || isApplyingPromo) return;
    setIsApplyingPromo(true);
    try {
      const ok = await applyPromoCode(trimmed);
      if (ok) setPromoInput("");
    } finally {
      setIsApplyingPromo(false);
    }
  };

  const rememberCartForGateway = (gateway: Omit<GatewayCheckoutSnapshot, 'items' | 'savedAt'>) => {
    saveGatewayCheckout({ ...gateway, items: cart });
  };

  const leaveCheckoutTo = (url: string, gateway: Omit<GatewayCheckoutSnapshot, 'items' | 'savedAt'>) => {
    // Košík si zapamatovat: po návratu bez zaplacení ho obnovíme
    rememberCartForGateway(gateway);
    // Stejná dávka renderu: košík se vyprázdní, ale zobrazí se přesměrování
    setIsLeavingToGateway(true);
    clearCart();
    window.location.href = url;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const requiredFields: (keyof typeof formData)[] = [
      'firstName', 'lastName', 'email', 'phone', 'street', 'houseNumber', 'city', 'zip'
    ];

    const fieldLabels: Record<string, string> = {
      firstName: 'Jméno',
      lastName: 'Příjmení',
      email: 'Email',
      phone: 'Telefon',
      houseNumber: 'Číslo popisné',
      city: 'Město',
      zip: 'PSČ',
      street: 'Ulice',
      deliveryMethod: 'Způsob dopravy',
      paymentMethod: 'Způsob platby'
    };

    const missingFields: string[] = [];
    const newErrors: Record<string, string> = {};

    requiredFields.forEach(field => {
      const value = formData[field];
      if (field === 'phone') {
        if (!value || value.toString().trim() === '+420') {
          const msg = `Pole ${fieldLabels[field]} je povinné`;
          missingFields.push(fieldLabels[field]);
          newErrors[field] = msg;
        }
      } else if (!value) {
        const msg = `Pole ${fieldLabels[field]} je povinné`;
        missingFields.push(fieldLabels[field]);
        newErrors[field] = msg;
      }
    });

    if (!billingSameAsDelivery) {
      if (!formData.billingHouseNumber) {
        newErrors.billingHouseNumber = 'Povinné pole';
        missingFields.push('Fakturační číslo popisné');
      }
      if (!formData.billingCity) {
        newErrors.billingCity = 'Povinné pole';
        missingFields.push('Fakturační město');
      }
      if (!formData.billingZip) {
        newErrors.billingZip = 'Povinné pole';
        missingFields.push('Fakturační PSČ');
      }
    }

    if (formData.isCompany) {
      if (!formData.companyName) {
        newErrors.companyName = 'Povinné pole';
        missingFields.push('Název firmy');
      }
      if (!formData.ico) {
        newErrors.ico = 'Povinné pole';
        missingFields.push('IČO');
      }
    }

    if (!formData.deliveryMethod) {
      newErrors.deliveryMethod = 'Prosím vyberte způsob dopravy';
      missingFields.push(fieldLabels.deliveryMethod);
    } else if (formData.deliveryMethod === 'zasilkovna' && !formData.packetaPointId) {
      newErrors.deliveryMethod = 'Prosím vyberte výdejní místo Zásilkovny';
      missingFields.push('Výdejní místo Zásilkovny');
    }

    if (!formData.paymentMethod) {
      newErrors.paymentMethod = 'Prosím vyberte způsob platby';
      missingFields.push(fieldLabels.paymentMethod);
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      toast({
        title: "Chybějící údaje",
        description: `Prosím vyplňte: ${missingFields.join(', ')}`,
        variant: "destructive"
      });
      const firstInvalidField = Object.keys(newErrors).find(
        key => key !== 'paymentMethod' && key !== 'deliveryMethod'
      );
      if (firstInvalidField) {
        document.querySelector<HTMLElement>(`[name="${firstInvalidField}"]`)?.focus();
      } else if (newErrors.deliveryMethod) {
        document.getElementById('checkout-delivery')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    // Calculate total required bottles per base flavor
    const requiredStock: Record<string, number> = {};

    cart.forEach(item => {
      if (item.flavorMode === 'mix' && item.mixConfiguration) {
        Object.entries(item.mixConfiguration).forEach(([key, count]) => {
          const qtyCount = Number(count) || 0;
          if (qtyCount > 0) {
            requiredStock[key] = (requiredStock[key] || 0) + qtyCount * item.quantity;
          }
        });
      } else if (item.flavor) {
        const flavorKey = resolveFlavorKey(item.flavor);
        if (flavorKey) {
          requiredStock[flavorKey] = (requiredStock[flavorKey] || 0) + item.quantity * (item.pack ?? 1);
        }
      }
    });

    // 1. Stock Check
    for (const [flavorKey, amount] of Object.entries(requiredStock)) {
      const invProduct = products.find(p => p.sku === flavorKey);
      if (amount > 0 && invProduct && (invProduct.is_active === false || getStock(flavorKey) < amount)) {
        const missing = Math.max(0, amount - getStock(flavorKey));
        toast({
          title: "Chyba objednávky",
          description: invProduct.is_active === false
            ? `Příchuť ${flavorKey.toUpperCase()} je momentálně nedostupná.`
            : `Nedostatek skladových zásob pro příchuť ${flavorKey.toUpperCase()}. Chybí ${missing} ks lahviček.`,
          variant: "destructive"
        });
        return;
      }
    }

    startTransition(() => {
      setIsProcessing(true);
    });

    try {
      // 2. Optional Account Creation
      if (formData.createAccount && !user) {
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: formData.email,
          password: formData.password as string,
          options: {
            data: {
              full_name: `${formData.firstName} ${formData.lastName}`,
              account_type: formData.isCompany ? 'company' : 'personal',
            },
          },
        });

        if (authError) throw authError;

        if (authData.user) {
          const profileData = {
            id: authData.user.id,
            email: formData.email,
            full_name: `${formData.firstName} ${formData.lastName}`,
            account_type: formData.isCompany ? 'company' : 'personal',
            address: {
              delivery: {
                phone: formData.phone,
                street: formData.street,
                houseNumber: formData.houseNumber,
                city: formData.city,
                zip: formData.zip,
              },
            }
          };

          await supabase.from("profiles").upsert(profileData);

          toast({
            title: "Účet vytvořen",
            description: "Váš účet byl úspěšně vytvořen a objednávka pokračuje.",
          });
        }
      }

      const shippingCost = shippingCostCzk;
      const orderSignature = JSON.stringify({
        email: formData.email.trim().toLowerCase(),
        deliveryMethod: formData.deliveryMethod,
        packetaPointId: formData.packetaPointId,
        country: selectedCountry.code,
        currency: selectedCountry.currency,
        promoCode: appliedPromoCode?.code || null,
        total: cartTotal + shippingCost,
        items: cart.map((item) => [
          item.id,
          item.quantity,
          item.pack,
          item.flavor,
          item.flavorMode,
          item.subscriptionInterval || null,
        ]),
      });

      let newOrder: Order;
      const cachedAttempt = reusableOrderRef.current;

      if (cachedAttempt && cachedAttempt.signature === orderSignature) {
        newOrder = {
          ...cachedAttempt.order,
          delivery_info: {
            ...cachedAttempt.order.delivery_info,
            paymentMethod: formData.paymentMethod,
          },
        };
        if (cachedAttempt.order.delivery_info?.paymentMethod !== formData.paymentMethod) {
          await supabase
            .from('orders')
            .update({ delivery_info: newOrder.delivery_info })
            .eq('id', newOrder.id);
        }
        reusableOrderRef.current = { ...cachedAttempt, order: newOrder };
      } else {
        const orderNumber = `BUP${Math.floor(Date.now() / 1000)}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;

        // 3. Create Order Record
        newOrder = {
          id: orderNumber,
          date: new Date().toISOString(),
          customer: {
            name: `${formData.firstName || ''} ${formData.lastName || ''}`.trim() || formData.email,
            email: formData.email,
          },
          delivery_info: {
            firstName: formData.firstName,
            lastName: formData.lastName,
            phone: formData.phone,
            street: formData.street,
            city: formData.city,
            zip: formData.zip,
            houseNumber: formData.houseNumber,
            billingSameAsDelivery,
            isCompany: formData.isCompany,
            companyName: formData.companyName,
            ico: formData.ico,
            dic: formData.dic,
            billingStreet: billingSameAsDelivery ? formData.street : formData.billingStreet,
            billingHouseNumber: billingSameAsDelivery ? formData.houseNumber : formData.billingHouseNumber,
            billingCity: billingSameAsDelivery ? formData.city : formData.billingCity,
            billingZip: billingSameAsDelivery ? formData.zip : formData.billingZip,
            deliveryMethod: formData.deliveryMethod,
            paymentMethod: formData.paymentMethod,
            packetaPointId: formData.packetaPointId,
            promoCode: appliedPromoCode?.code || null,
            country: selectedCountry.code,
            currency: selectedCountry.currency,
            chargedTotal: orderTotalCurrency,
          },
          items: cart.map(item => {
            const finalPrice = item.subscriptionInterval ? item.price * (1 - subDiscountPct / 100) : item.price;
            return {
              sku: item.flavorMode === 'mix' ? `mix-${item.pack}` : `${item.flavor}-${item.pack}`,
              name: item.name,
              quantity: item.quantity,
              price: parseFloat(finalPrice.toFixed(2)),
              mixConfiguration: item.mixConfiguration,
              subscriptionInterval: item.subscriptionInterval
            };
          }),
          total: cartTotal + shippingCost,
          status: 'pending',
          is_subscription_order: cart.some(item => !!item.subscriptionInterval)
        };

        const orderSaved = await addOrder(newOrder);

        if (!orderSaved) {
          toast({
            title: "Chyba",
            description: "Nepodařilo se uložit objednávku. Zkuste to prosím znovu.",
            variant: "destructive"
          });
          startTransition(() => {
            setIsProcessing(false);
          });
          return;
        }

        // Do not deduct stock for an order rejected by the database promo limit.
        for (const [flavor, amount] of Object.entries(requiredStock)) {
          if (amount > 0 && products.some(p => p.sku === flavor)) {
            await decrementStock(flavor, amount);
          }
        }

        // Mark abandoned cart as recovered
        try {
          await fetch('/api/abandoned-cart', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: formData.email, action: 'recover' })
          });
        } catch (e) {
          console.warn('Failed to recover abandoned cart:', e);
        }

        reusableOrderRef.current = { order: newOrder, signature: orderSignature };

        // Zákazník původní nezaplacenou objednávku změnil: starou stornovat, ať v CRM nevisí dvě
        const previous = previousGatewayOrderRef.current;
        if (previous && previous.orderNumber !== newOrder.id) {
          previousGatewayOrderRef.current = null;
          void abandonGatewayOrder(previous.orderNumber, previous.paymentId);
        }
      }

      const orderNumber = newOrder.id;
      const isSubscription = cart.some(item => item.subscriptionInterval);

      // Manual Bank Transfer
      if (formData.paymentMethod === 'transfer_manual') {
        reusableOrderRef.current = null;
        clearCart();
        const finalTotal = cartTotal + shippingCost;
        void sendOrderConfirmationEmail(
          formData.email,
          orderNumber,
          `${formData.firstName} ${formData.lastName}`,
          newOrder.items,
          finalTotal
        );
        navigate(`/payment/success?paymentId=TRANSFER-${orderNumber}&orderNumber=${orderNumber}&amount=${finalTotal}&status=pending`);
        return;
      }

      // Stripe (FOR SUBSCRIPTIONS)
      if (isSubscription) {
        setPendingOrder(newOrder);
        setIsRedirecting(true);
        try {
          const stripeRes = await fetch('/api/create-stripe-session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderNumber: newOrder.id,
              customerEmail: formData.email,
              total: newOrder.total,
              items: newOrder.items,
              origin: window.location.origin,
              customer: {
                name: `${formData.firstName} ${formData.lastName}`.trim(),
                phone: formData.phone,
                address: {
                  line1: `${formData.street} ${formData.houseNumber}`.trim(),
                  city: formData.city,
                  postal_code: formData.zip,
                  country: selectedCountry.code,
                },
              },
            }),
          });

          const stripeData = await stripeRes.json();
          if (stripeRes.ok && stripeData.url) {
            reusableOrderRef.current = null;
            leaveCheckoutTo(stripeData.url, { orderNumber: newOrder.id, provider: 'stripe' });
            return;
          } else {
            throw new Error(stripeData.error || 'Nepodařilo se vytvořit Stripe relaci');
          }
        } catch (stripeError: any) {
          toast({
            title: "Chyba předplatného",
            description: stripeError.message || "Nepodařilo se inicializovat Stripe Checkout.",
            variant: "destructive"
          });
          startTransition(() => {
            setIsProcessing(false);
            setIsRedirecting(false);
          });
          return;
        }
      }

      // GoPay (KARTA / PŘÍMÉ APPLE PAY & GOOGLE PAY V4)
      setPendingOrder(newOrder);
      setIsRedirecting(true);
      try {
        let gopayData: any = reusableOrderRef.current?.v4Session;
        let gopayOk = Boolean(gopayData);

        if (!gopayData) {
          const gopayRes = await fetch('/api/create-gopay-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              orderNumber: newOrder.id,
              items: newOrder.items.map(item => ({
                ...item,
                // eslint-disable-next-line no-control-regex
                name: item.name.replace(/[^\x00-\xFF\u0100-\u017F]/g, '').trim()
              }))
            }),
          });
          gopayOk = gopayRes.ok;
          gopayData = await gopayRes.json();
        }

        if (!gopayOk || !gopayData?.id) {
          // Původní objednávka už zaplatit nejde (vypršela, stornovaná): příště vytvořit novou
          if (gopayData?.code === 'ORDER_NOT_PAYABLE') {
            reusableOrderRef.current = null;
            previousGatewayOrderRef.current = null;
          }
          throw new Error(gopayData?.error || 'Nepodařilo se vytvořit GoPay platbu');
        }

        await supabase.from('orders').update({
          delivery_info: {
            ...newOrder.delivery_info,
            gopayPaymentId: gopayData.id
          }
        }).eq('id', newOrder.id);

        const isDirectWalletChoice =
          formData.paymentMethod === 'google_pay' || formData.paymentMethod === 'apple_pay';

        // GoPay API v4: přímá platba peněženkou na naší stránce bez přesměrování na gopay.com
        if (isDirectWalletChoice && isGoPayV4Session(gopayData)) {
          reusableOrderRef.current = {
            order: newOrder,
            signature: orderSignature,
            v4Session: gopayData,
          };

          if (formData.paymentMethod === 'google_pay') {
            const directOutcome = await runDirectGooglePayPayment(gopayData, {
              onBefore3DSRedirect: () => {
                reusableOrderRef.current = null;
                rememberCartForGateway({ orderNumber: newOrder.id, provider: 'gopay', paymentId: String(gopayData.id), order: newOrder, signature: orderSignature });
                setIsLeavingToGateway(true);
                clearCart();
              },
            });

            if (directOutcome.outcome === 'succeeded') {
              reusableOrderRef.current = null;
              clearCart();
              navigate(
                `/payment/success?paymentId=${encodeURIComponent(gopayData.id)}&orderNumber=${encodeURIComponent(newOrder.id)}&amount=${newOrder.total}&provider=gopay`
              );
              return;
            }

            if (directOutcome.outcome === 'canceled') {
              startTransition(() => {
                setIsProcessing(false);
                setIsRedirecting(false);
              });
              return;
            }

            if (directOutcome.outcome === 'needs_button') {
              setGopayPreAttachedSdk(directOutcome.sdk);
              setGopayWalletSession(gopayData);
              setIsGopayWalletModalOpen(true);
              startTransition(() => {
                setIsRedirecting(false);
              });
              return;
            }

            if (directOutcome.outcome === 'unavailable') {
              if (gopayData.gw_url) {
                reusableOrderRef.current = null;
                leaveCheckoutTo(gopayData.gw_url, { orderNumber: newOrder.id, provider: 'gopay', paymentId: String(gopayData.id), order: newOrder, signature: orderSignature });
                return;
              }
              throw new Error('Google Pay není v tomto prohlížeči dostupný.');
            }

            toast({
              title: 'Platba nebyla schválena',
              description: directOutcome.message || 'Zkuste prosím jinou kartu nebo platební metodu.',
              variant: 'destructive',
            });
            startTransition(() => {
              setIsProcessing(false);
              setIsRedirecting(false);
            });
            return;
          }

          // Apple Pay (GoPay API v4): otevře nativní <apple-pay-button> přímo nad pokladnou
          setGopayPreAttachedSdk(null);
          setGopayWalletSession(gopayData);
          setIsGopayWalletModalOpen(true);
          startTransition(() => {
            setIsRedirecting(false);
          });
          return;
        }

        if (gopayData.gw_url) {
          reusableOrderRef.current = null;
          leaveCheckoutTo(gopayData.gw_url, { orderNumber: newOrder.id, provider: 'gopay', paymentId: String(gopayData.id), order: newOrder, signature: orderSignature });
          return;
        }

        throw new Error(gopayData.error || 'Nepodařilo se vytvořit GoPay platbu');
      } catch (gopayError: any) {
        toast({
          title: "Chyba platby",
          description: gopayError.message || "Nepodařilo se inicializovat platební bránu GoPay.",
          variant: "destructive"
        });
        startTransition(() => {
          setIsProcessing(false);
          setIsRedirecting(false);
        });
      }
    } catch (error) {
      if (error instanceof PromoCodeUnavailableError) {
        removePromoCode();
        toast({ title: "Slevový kód nelze použít", description: error.message, variant: "destructive" });
        setIsProcessing(false);
        return;
      }
      console.error('Checkout error:', error);
      toast({
        title: "Technická chyba",
        description: "Při zpracování objednávky došlo k chybě.",
        variant: "destructive"
      });
      startTransition(() => {
        setIsProcessing(false);
      });
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
    if (name === 'phone') {
      const filteredValue = value.replace(/[^\d+\s]/g, '');
      setFormData(prev => ({ ...prev, [name]: filteredValue }));
      return;
    }
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const inputClass = (hasError?: string) =>
    cn(
      "mt-1.5 h-12 w-full min-w-0 rounded-[10px] border-2 bg-bu-cream px-4 text-base text-forest-deep placeholder:text-forest-deep/45 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-forest/30",
      hasError
        ? "border-destructive bg-destructive/5"
        : "border-forest/20 focus:border-forest"
    );

  const clearDeliveryError = () => {
    if (!errors.deliveryMethod) return;
    setErrors(prev => {
      const next = { ...prev };
      delete next.deliveryMethod;
      return next;
    });
  };

  const renderFieldError = (fieldKey: string) =>
    errors[fieldKey] ? (
      <p id={`${fieldKey}-error`} className="mt-1 flex items-center gap-1 text-xs font-semibold text-destructive">
        <AlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
        <span>{errors[fieldKey]}</span>
      </p>
    ) : null;

  const deliveryOptions = [
    {
      id: 'personal',
      icon: MapPin,
      title: 'Osobní vyzvednutí (Brno)',
      note: 'Mendelova univerzita, po předchozí domluvě na objednavky@drinkboostup.cz',
    },
    {
      id: 'zasilkovna',
      icon: Package,
      title: 'Zásilkovna',
      note: 'Na výdejní místo nebo Z-BOX',
    },
    {
      id: 'courier',
      icon: Truck,
      title: 'Kurýr na adresu',
      note: 'Doručení přímo k tobě domů',
    },
  ].filter(
    (m) =>
      selectedCountry.methods[m.id as DeliveryMethodId] !== undefined &&
      selectedCountry.methods[m.id as DeliveryMethodId] !== null
  );

  useEffect(() => {
    if (formData.paymentMethod === 'apple_pay' || formData.paymentMethod === 'google_pay') {
      preloadGoPayWalletResources(formData.paymentMethod);
    }
  }, [formData.paymentMethod]);

  const applePaySession = (window as Window & {
    ApplePaySession?: { canMakePayments(): boolean };
  }).ApplePaySession;
  const isSafariOnly =
    /Safari\//i.test(navigator.userAgent) &&
    !/(Chrome|Chromium|CriOS|Edg|OPR)\//i.test(navigator.userAgent);
  const canOfferApplePay = !hasSubscription && window.isSecureContext && !!applePaySession?.canMakePayments();
  const canOfferGooglePay =
    !hasSubscription &&
    window.isSecureContext &&
    !isSafariOnly &&
    typeof window.PaymentRequest === 'function';

  const paymentOptions = [
    ...(canOfferApplePay ? [{ id: 'apple_pay', icon: CreditCard, title: 'Apple Pay', note: 'Okamžitá platba v prohlížeči' }] : []),
    ...(canOfferGooglePay ? [{ id: 'google_pay', icon: CreditCard, title: 'Google Pay', note: 'Okamžitá platba v prohlížeči' }] : []),
    {
      id: 'card',
      icon: CreditCard,
      title: 'Platební karta',
      note: hasSubscription ? 'Stripe Checkout · opakovaná platba' : 'GoPay · včetně Apple Pay a Google Pay',
    },
    {
      id: 'transfer_manual',
      icon: Landmark,
      title: 'Bankovní převod',
      note: 'Platba převodem na účet (QR kód)',
    },
  ];

  return (
    <div className="boostup-v2 min-h-screen bg-bu-cream text-forest-deep">
      <header className="border-b-2 border-forest bg-bu-cream">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5 md:h-[72px] lg:px-8">
          <Link to="/" className="shrink-0 text-forest" aria-label="BoostUp – domů">
            <Logo className="h-6 md:h-7" />
          </Link>
          <button
            type="button"
            onClick={() => navigate('/', { replace: true, state: { openCart: true } })}
            className="inline-flex items-center gap-2 text-sm font-semibold text-forest transition-colors hover:text-ember"
          >
            <ArrowLeft className="size-4 shrink-0" />
            <span>Zpět k výběru</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10 lg:px-8 lg:py-14">
        <h1 className="display-md text-forest">Dokončení nákupu</h1>

        {isLeavingToGateway ? (
          <div
            data-testid="checkout-redirecting"
            role="status"
            className="mt-8 flex flex-col items-center gap-3 rounded-card border-2 border-forest/20 p-10 text-center"
          >
            <Loader2 className="size-8 animate-spin text-forest" aria-hidden="true" />
            <p className="title-card text-forest">Přesměrováváme na platební bránu…</p>
            <p className="text-base text-forest-deep/75">Prosím nezavírejte okno.</p>
          </div>
        ) : cart.length === 0 ? (
          <div className="mt-8 rounded-card border-2 border-dashed border-forest/40 p-10 text-center">
            <p className="title-card text-forest">Košík je prázdný</p>
            <p className="mt-2 text-base text-forest-deep/75">
              Vyber si příchuť a balení na úvodní stránce.
            </p>
            <Button asChild variant="bu-lime" size="lg" className="mt-6">
              <a href="/#koupit">
                Vybrat BoostUp <ArrowRight />
              </a>
            </Button>
          </div>
        ) : (
          <>
            <div className="mt-6">
              <Elements stripe={stripePromise}>
                <StripeExpressButtons />
              </Elements>
            </div>

            <form
              id="checkout-form"
              noValidate
              onSubmit={handleSubmit}
              className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_380px]"
            >
              <div className="min-w-0 space-y-5">
                {/* 1. Kontakt a doručení */}
                <Panel
                  icon={UserIcon}
                  title="Kontakt a doručení"
                  aside={
                    <div className="flex rounded-full border-2 border-forest/20 p-1 text-sm font-bold">
                      {[
                        { v: false, l: 'Osobní' },
                        { v: true, l: 'Firemní' },
                      ].map((o) => (
                        <button
                          key={o.l}
                          type="button"
                          aria-pressed={formData.isCompany === o.v}
                          onClick={() => setFormData(prev => ({ ...prev, isCompany: o.v }))}
                          className={cn(
                            "rounded-full px-4 py-1.5 transition-colors",
                            formData.isCompany === o.v ? "bg-forest text-bu-lime" : "text-forest"
                          )}
                        >
                          {o.l}
                        </button>
                      ))}
                    </div>
                  }
                >
                  <div className="grid gap-4 sm:grid-cols-2">
                    {formData.isCompany && (
                      <>
                        <div className="min-w-0 sm:col-span-2">
                          <label htmlFor="companyName" className="block text-sm font-semibold text-forest-deep">
                            Název firmy <span aria-hidden="true">*</span>
                          </label>
                          <input
                            id="companyName"
                            name="companyName"
                            required
                            autoComplete="organization"
                            aria-invalid={errors.companyName ? "true" : "false"}
                            aria-describedby={errors.companyName ? "companyName-error" : undefined}
                            value={formData.companyName}
                            onChange={handleChange}
                            placeholder="Např. BoostUp Supplements s.r.o."
                            className={inputClass(errors.companyName)}
                          />
                          {renderFieldError('companyName')}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <label htmlFor="ico" className="block text-sm font-semibold text-forest-deep">
                              IČO <span aria-hidden="true">*</span>
                            </label>
                            <button
                              type="button"
                              disabled={isFetchingAres || !formData.ico.trim()}
                              onClick={() => void handleFetchAres(formData.ico, true)}
                              className="inline-flex items-center gap-1 text-xs font-bold text-forest underline-offset-2 hover:underline disabled:opacity-45"
                            >
                              {isFetchingAres ? (
                                <Loader2 className="size-3.5 animate-spin" />
                              ) : (
                                <Search className="size-3.5" />
                              )}
                              <span>{isFetchingAres ? 'Načítám...' : 'Načíst z ARES'}</span>
                            </button>
                          </div>
                          <input
                            id="ico"
                            name="ico"
                            required
                            inputMode="numeric"
                            autoCorrect="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            aria-invalid={errors.ico ? "true" : "false"}
                            aria-describedby={errors.ico ? "ico-error" : undefined}
                            value={formData.ico}
                            onChange={handleChange}
                            placeholder="24045560"
                            className={inputClass(errors.ico)}
                          />
                          {renderFieldError('ico')}
                        </div>
                        <div className="min-w-0">
                          <label htmlFor="dic" className="block text-sm font-semibold text-forest-deep">
                            DIČ
                          </label>
                          <input
                            id="dic"
                            name="dic"
                            autoCorrect="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            value={formData.dic}
                            onChange={handleChange}
                            placeholder="CZ12345678"
                            className={inputClass()}
                          />
                        </div>
                      </>
                    )}

                    <div className="min-w-0">
                      <label htmlFor="firstName" className="block text-sm font-semibold text-forest-deep">
                        Jméno <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="firstName"
                        name="firstName"
                        required
                        autoComplete="given-name"
                        aria-invalid={errors.firstName ? "true" : "false"}
                        aria-describedby={errors.firstName ? "firstName-error" : undefined}
                        value={formData.firstName}
                        onChange={handleChange}
                        className={inputClass(errors.firstName)}
                      />
                      {renderFieldError('firstName')}
                    </div>

                    <div className="min-w-0">
                      <label htmlFor="lastName" className="block text-sm font-semibold text-forest-deep">
                        Příjmení <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="lastName"
                        name="lastName"
                        required
                        autoComplete="family-name"
                        aria-invalid={errors.lastName ? "true" : "false"}
                        aria-describedby={errors.lastName ? "lastName-error" : undefined}
                        value={formData.lastName}
                        onChange={handleChange}
                        className={inputClass(errors.lastName)}
                      />
                      {renderFieldError('lastName')}
                    </div>

                    <div className="min-w-0">
                      <label htmlFor="email" className="block text-sm font-semibold text-forest-deep">
                        E-mail <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        autoComplete="email"
                        autoCorrect="off"
                        autoCapitalize="none"
                        spellCheck={false}
                        aria-invalid={errors.email ? "true" : "false"}
                        aria-describedby={errors.email ? "email-error" : undefined}
                        value={formData.email}
                        onChange={handleChange}
                        className={inputClass(errors.email)}
                      />
                      {renderFieldError('email')}
                    </div>

                    <div className="min-w-0">
                      <label htmlFor="phone" className="block text-sm font-semibold text-forest-deep">
                        Telefon <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="phone"
                        name="phone"
                        type="tel"
                        required
                        autoComplete="tel"
                        aria-invalid={errors.phone ? "true" : "false"}
                        aria-describedby={errors.phone ? "phone-error" : undefined}
                        value={formData.phone}
                        onChange={handleChange}
                        className={inputClass(errors.phone)}
                      />
                      {renderFieldError('phone')}
                    </div>

                    {hasSubscription && !user && (
                      <div className="min-w-0 space-y-3 rounded-card border-2 border-forest/30 bg-bu-lime/30 p-4 sm:col-span-2">
                        <div className="flex items-start gap-3">
                          <UserPlus className="mt-0.5 size-5 shrink-0 text-forest" />
                          <div className="min-w-0 text-sm">
                            <p className="font-bold text-forest-deep">Doporučujeme založit účet</p>
                            <p className="mt-0.5 leading-relaxed text-forest-deep/80">
                              U předplatného půjde měnit dopravu, termín odeslání i předplatné spravovat či zrušit přímo v účtu.
                            </p>
                          </div>
                        </div>
                        <label className="flex cursor-pointer items-center gap-3">
                          <Checkbox
                            aria-label="Vytvořit účet k tomuto e-mailu"
                            className="size-5 border-2 border-forest data-[state=checked]:border-forest data-[state=checked]:bg-forest data-[state=checked]:text-bu-lime"
                            checked={formData.createAccount}
                            onCheckedChange={(v) => setFormData(prev => ({ ...prev, createAccount: !!v }))}
                          />
                          <span className="text-sm font-semibold text-forest-deep">
                            Vytvořit účet k tomuto e-mailu
                          </span>
                        </label>
                        {formData.createAccount && (
                          <div>
                            <label htmlFor="password" className="block text-sm font-semibold text-forest-deep">
                              Heslo pro účet (min. 8 znaků) <span aria-hidden="true">*</span>
                            </label>
                            <input
                              type="password"
                              name="password"
                              id="password"
                              minLength={8}
                              autoComplete="new-password"
                              value={formData.password}
                              onChange={handleChange}
                              className={inputClass()}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid gap-4 sm:col-span-2 sm:grid-cols-[1fr_160px]">
                      <div className="min-w-0">
                        <label htmlFor="street" className="block text-sm font-semibold text-forest-deep">
                          Ulice <span aria-hidden="true">*</span>
                        </label>
                        <input
                          id="street"
                          name="street"
                          required
                          autoComplete="shipping address-line1"
                          aria-invalid={errors.street ? "true" : "false"}
                          aria-describedby={errors.street ? "street-error" : undefined}
                          value={formData.street}
                          onChange={handleChange}
                          className={inputClass(errors.street)}
                        />
                        {renderFieldError('street')}
                      </div>

                      <div className="min-w-0">
                        <label htmlFor="houseNumber" className="block text-sm font-semibold text-forest-deep">
                          Číslo popisné <span aria-hidden="true">*</span>
                        </label>
                        <input
                          id="houseNumber"
                          name="houseNumber"
                          required
                          autoComplete="shipping address-line2"
                          aria-invalid={errors.houseNumber ? "true" : "false"}
                          aria-describedby={errors.houseNumber ? "houseNumber-error" : undefined}
                          value={formData.houseNumber}
                          onChange={handleChange}
                          className={inputClass(errors.houseNumber)}
                        />
                        {renderFieldError('houseNumber')}
                      </div>
                    </div>

                    <div className="min-w-0">
                      <label htmlFor="city" className="block text-sm font-semibold text-forest-deep">
                        Město <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="city"
                        name="city"
                        required
                        autoComplete="shipping address-level2"
                        aria-invalid={errors.city ? "true" : "false"}
                        aria-describedby={errors.city ? "city-error" : undefined}
                        value={formData.city}
                        onChange={handleChange}
                        className={inputClass(errors.city)}
                      />
                      {renderFieldError('city')}
                    </div>

                    <div className="min-w-0">
                      <label htmlFor="zip" className="block text-sm font-semibold text-forest-deep">
                        PSČ <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="zip"
                        name="zip"
                        required
                        inputMode="numeric"
                        autoComplete="shipping postal-code"
                        aria-invalid={errors.zip ? "true" : "false"}
                        aria-describedby={errors.zip ? "zip-error" : undefined}
                        value={formData.zip}
                        onChange={handleChange}
                        className={inputClass(errors.zip)}
                      />
                      {renderFieldError('zip')}
                    </div>
                  </div>
                </Panel>

                {/* 2. Fakturační údaje */}
                <Panel
                  icon={FileText}
                  title="Fakturační údaje"
                  aside={
                    <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-forest">
                      <Checkbox
                        id="billingSame"
                        aria-label="Stejné jako doručovací"
                        checked={billingSameAsDelivery}
                        onCheckedChange={(checked) => setBillingSameAsDelivery(checked as boolean)}
                        className="size-4 border-2 border-forest data-[state=checked]:border-forest data-[state=checked]:bg-forest data-[state=checked]:text-bu-lime"
                      />
                      <span>Stejné jako doručovací</span>
                    </label>
                  }
                >
                  {billingSameAsDelivery ? (
                    <p className="text-base text-forest-deep/75">
                      Fakturu vystavíme na doručovací údaje.
                    </p>
                  ) : (
                    <fieldset className="grid gap-4 sm:grid-cols-2">
                      <legend className="sr-only">Odlišná fakturační adresa</legend>
                      <div className="grid gap-4 sm:col-span-2 sm:grid-cols-[1fr_160px]">
                        <div className="min-w-0">
                          <label htmlFor="billingStreet" className="block text-sm font-semibold text-forest-deep">
                            Ulice
                          </label>
                          <input
                            id="billingStreet"
                            name="billingStreet"
                            autoComplete="billing address-line1"
                            value={formData.billingStreet}
                            onChange={handleChange}
                            className={inputClass()}
                          />
                        </div>
                        <div className="min-w-0">
                          <label htmlFor="billingHouseNumber" className="block text-sm font-semibold text-forest-deep">
                            Číslo popisné <span aria-hidden="true">*</span>
                          </label>
                          <input
                            id="billingHouseNumber"
                            name="billingHouseNumber"
                            required
                            autoComplete="billing address-line2"
                            aria-invalid={errors.billingHouseNumber ? "true" : "false"}
                            aria-describedby={errors.billingHouseNumber ? "billingHouseNumber-error" : undefined}
                            value={formData.billingHouseNumber}
                            onChange={handleChange}
                            className={inputClass(errors.billingHouseNumber)}
                          />
                          {renderFieldError('billingHouseNumber')}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <label htmlFor="billingCity" className="block text-sm font-semibold text-forest-deep">
                          Město <span aria-hidden="true">*</span>
                        </label>
                        <input
                          id="billingCity"
                          name="billingCity"
                          required
                          autoComplete="billing address-level2"
                          aria-invalid={errors.billingCity ? "true" : "false"}
                          aria-describedby={errors.billingCity ? "billingCity-error" : undefined}
                          value={formData.billingCity}
                          onChange={handleChange}
                          className={inputClass(errors.billingCity)}
                        />
                        {renderFieldError('billingCity')}
                      </div>
                      <div className="min-w-0">
                        <label htmlFor="billingZip" className="block text-sm font-semibold text-forest-deep">
                          PSČ <span aria-hidden="true">*</span>
                        </label>
                        <input
                          id="billingZip"
                          name="billingZip"
                          required
                          inputMode="numeric"
                          autoComplete="billing postal-code"
                          aria-invalid={errors.billingZip ? "true" : "false"}
                          aria-describedby={errors.billingZip ? "billingZip-error" : undefined}
                          value={formData.billingZip}
                          onChange={handleChange}
                          className={inputClass(errors.billingZip)}
                        />
                        {renderFieldError('billingZip')}
                      </div>
                    </fieldset>
                  )}
                </Panel>

                {/* 3. Způsob dopravy */}
                <Panel
                  icon={Truck}
                  title="Způsob dopravy"
                  aside={
                    activeCountries.length > 1 ? (
                      <div className="flex rounded-full border-2 border-forest/20 p-1 text-xs font-bold">
                        {activeCountries.map((ac) => (
                          <button
                            key={ac.code}
                            type="button"
                            aria-pressed={selectedCountry.code === ac.code}
                            onClick={() => setDeliveryCountry(ac.code)}
                            className={cn(
                              "rounded-full px-3 py-1 transition-colors",
                              selectedCountry.code === ac.code ? "bg-forest text-bu-lime" : "text-forest"
                            )}
                          >
                            {ac.name}
                          </button>
                        ))}
                      </div>
                    ) : undefined
                  }
                >
                  <div id="checkout-delivery" className={cn("grid scroll-mt-24 gap-3", deliveryOptions.length >= 3 ? "md:grid-cols-3" : "sm:grid-cols-2")}>
                    {deliveryOptions.map((d) => (
                      <Choice
                        key={d.id}
                        testId={`checkout-shipping-${d.id}`}
                        active={formData.deliveryMethod === d.id}
                        onClick={() => {
                          clearDeliveryError();
                          setFormData(prev => ({ ...prev, deliveryMethod: d.id }));
                        }}
                        icon={d.icon}
                        title={d.title}
                        note={d.note}
                      />
                    ))}
                  </div>

                  {renderFieldError('deliveryMethod')}

                  {formData.deliveryMethod === 'zasilkovna' && (
                    <div className="mt-4">
                      {!selectedPoint ? (
                        <PacketaWidget
                          country={selectedCountry.packetaCode}
                          onPointSelected={(point: any) => {
                            setSelectedPoint(point);
                            clearDeliveryError();
                            setFormData(prev => ({ ...prev, packetaPointId: point.id }));
                          }}
                        />
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border-2 border-forest bg-bu-lime/35 p-4">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-forest text-bu-lime">
                              <MapPin className="size-4" />
                            </span>
                            <div className="min-w-0" data-sentry-mask>
                              <p className="text-xs font-bold uppercase tracking-wider text-forest">
                                {content.checkout.delivery.pickupPoint}
                              </p>
                              <p className="break-words text-base font-bold text-forest-deep">
                                {selectedPoint.name}
                              </p>
                              <p className="break-words text-sm text-forest-deep/75">
                                {selectedPoint.street}, {selectedPoint.city}
                              </p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setSelectedPoint(null);
                              setFormData(prev => ({ ...prev, packetaPointId: '' }));
                            }}
                            className="!rounded-full border-2 border-forest bg-bu-cream text-xs font-bold text-forest-deep hover:bg-forest hover:text-bu-cream"
                          >
                            {content.checkout.delivery.changePoint}
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </Panel>

                {/* 4. Způsob platby */}
                <Panel icon={formData.isCompany ? Building2 : CreditCard} title="Způsob platby">
                  <div className="grid gap-3 sm:grid-cols-2">
                    {paymentOptions.map((p) => (
                      <Choice
                        key={p.id}
                        testId={`checkout-payment-${p.id}`}
                        active={formData.paymentMethod === p.id}
                        onClick={() => {
                          if (errors.paymentMethod) {
                            setErrors(prev => {
                              const next = { ...prev };
                              delete next.paymentMethod;
                              return next;
                            });
                          }
                          setFormData(prev => ({ ...prev, paymentMethod: p.id }));
                        }}
                        icon={p.icon}
                        title={p.title}
                        note={p.note}
                      />
                    ))}
                  </div>
                  {renderFieldError('paymentMethod')}
                </Panel>
              </div>

              {/* Right-hand Summary (Shrnutí) */}
              <aside className="min-w-0 space-y-4 lg:sticky lg:top-6">
                <div className="rounded-card border-2 border-forest bg-forest p-5 text-bu-cream md:p-6">
                  <h2 className="title-card text-bu-lime">Shrnutí</h2>

                  <div className="mt-4 space-y-3">
                    {cart.map((item) => (
                      <CartLineCard key={item.cartItemId || item.id} item={item} compact />
                    ))}
                  </div>

                  {/* Slevový kód */}
                  {!hasSubscription ? (
                    <div className="mt-5 border-t border-bu-cream/30 pt-4">
                      {appliedPromoCode ? (
                        <div className="flex items-center justify-between gap-2 rounded-[10px] border border-bu-lime/60 bg-forest-deep/50 px-3 py-2 text-sm">
                          <span className="flex items-center gap-2 font-semibold text-bu-lime">
                            <Tag className="size-4 shrink-0" />
                            Kód {appliedPromoCode.code} (−{appliedPromoCode.discount} %)
                          </span>
                          <button
                            type="button"
                            onClick={removePromoCode}
                            aria-label="Odebrat slevový kód"
                            className="rounded-full p-1 text-bu-cream/80 hover:bg-bu-cream/15 hover:text-bu-cream"
                          >
                            <X className="size-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            name="promoCodeInput"
                            aria-label="Slevový kód"
                            autoCorrect="off"
                            autoCapitalize="none"
                            spellCheck={false}
                            value={promoInput}
                            onChange={(e) => setPromoInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                                e.preventDefault();
                                void handleApplyPromo();
                              }
                            }}
                            placeholder="Slevový kód"
                            className="h-10 min-w-0 flex-1 rounded-[10px] border border-bu-cream/30 bg-forest-deep/40 px-3 text-sm text-bu-cream placeholder:text-bu-cream/60 outline-none focus:border-bu-lime"
                          />
                          <Button
                            type="button"
                            size="sm"
                            disabled={!promoInput.trim() || isApplyingPromo}
                            onClick={() => void handleApplyPromo()}
                            className="h-10 !rounded-[10px] border border-bu-lime bg-bu-lime/15 px-3 text-xs font-bold text-bu-lime hover:bg-bu-lime hover:text-forest-deep"
                          >
                            {isApplyingPromo ? '...' : 'Použít'}
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="mt-4 border-t border-bu-cream/30 pt-3 text-xs text-bu-cream/75">
                      U předplatného je sleva {subDiscountPct} % započítaná rovnou (nelze kombinovat se slevovým kódem).
                    </p>
                  )}

                  <dl className="mt-5 space-y-2 border-t border-bu-cream/30 pt-4 text-base">
                    <div className="flex justify-between gap-2">
                      <dt>Mezisoučet</dt>
                      <dd className="font-bold">
                        {formatMoney(convertPrice(cartTotal + discountAmount, selectedCountry), selectedCountry)}
                      </dd>
                    </div>
                    {discountAmount > 0 && (
                      <div className="flex justify-between gap-2 text-bu-lime">
                        <dt>Sleva</dt>
                        <dd className="font-bold">
                          −{formatMoney(convertPrice(discountAmount, selectedCountry), selectedCountry)}
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <dt>Doprava</dt>
                      <dd className={cn("font-bold", formData.deliveryMethod && shippingCostCurrency === 0 && "text-bu-lime")}>
                        {!formData.deliveryMethod
                          ? 'Vyberte dopravu'
                          : shippingCostCurrency === 0
                          ? 'Zdarma'
                          : formatMoney(shippingCostCurrency, selectedCountry)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t border-bu-cream/30 pt-4">
                    <span className="title-card">Celkem</span>
                    <span className="text-3xl font-extrabold text-bu-lime">
                      {formatMoney(orderTotalCurrency, selectedCountry)}
                    </span>
                  </div>
                  <p className="text-sm text-bu-cream/75">včetně DPH</p>

                  {/* Souhlas s VOP */}
                  <div className="mt-4 flex items-start gap-2.5 rounded-[12px] border border-bu-cream/25 bg-forest-deep/35 p-3">
                    <Checkbox
                      id="termsAccepted"
                      aria-label="Souhlasím s obchodními podmínkami a zásadami ochrany osobních údajů"
                      data-testid="checkout-terms"
                      checked={termsAccepted}
                      onCheckedChange={(checked) => setTermsAccepted(checked as boolean)}
                      className="mt-0.5 size-5 shrink-0 border-2 border-bu-cream data-[state=checked]:border-bu-lime data-[state=checked]:bg-bu-lime data-[state=checked]:text-forest-deep"
                    />
                    <Label
                      htmlFor="termsAccepted"
                      className="min-w-0 flex-1 cursor-pointer break-words text-xs leading-relaxed text-bu-cream/90"
                    >
                      Souhlasím s{' '}
                      <Link to="/obchodni-podminky" target="_blank" className="font-semibold text-bu-lime underline">
                        obchodními podmínkami
                      </Link>{' '}
                      a{' '}
                      <Link to="/ochrana-osobnich-udaju" target="_blank" className="font-semibold text-bu-lime underline">
                        zásadami ochrany osobních údajů
                      </Link>
                      . *
                    </Label>
                  </div>

                  <Button
                    data-testid="checkout-submit-btn"
                    type="submit"
                    variant="bu-lime"
                    size="xl"
                    disabled={isProcessing || cart.length === 0 || !isSalesEnabled || !termsAccepted}
                    className="mt-5 w-full"
                  >
                    {isProcessing ? (
                      <Loader2 className="size-5 animate-spin" />
                    ) : !isSalesEnabled ? (
                      content.checkout.summary.salesDisabled
                    ) : (
                      <>
                        Závazně objednat <ArrowRight />
                      </>
                    )}
                  </Button>

                  {!isSalesEnabled && (
                    <div className="mt-4 flex items-start gap-3 rounded-[12px] border-2 border-wine bg-bu-cream p-3 text-wine">
                      <AlertCircle className="mt-0.5 size-5 shrink-0" />
                      <div className="text-left text-xs">
                        <p className="font-bold">{content.checkout.summary.salesDisabledAlert}</p>
                        <p className="mt-0.5">{content.checkout.summary.salesDisabledDesc}</p>
                      </div>
                    </div>
                  )}
                </div>

                <FreeShippingBar
                  total={cartTotal}
                  packCounts={cart.map((it) => it.pack ?? 1)}
                />
              </aside>
            </form>
          </>
        )}

        <StripePaymentModal
          clientSecret={clientSecret || ''}
          isOpen={isStripeModalOpen}
          onClose={() => {
            setIsStripeModalOpen(false);
            setIsProcessing(false);
          }}
          orderNumber={pendingOrder?.id || ''}
          amount={pendingOrder?.total || 0}
        />

        <GoPayV4WalletModal
          isOpen={isGopayWalletModalOpen}
          walletMethod={
            (formData.paymentMethod === 'apple_pay' ? 'apple_pay' : 'google_pay') as GoPayWalletMethod
          }
          session={gopayWalletSession}
          preAttachedSdk={gopayPreAttachedSdk}
          orderNumber={pendingOrder?.id || ''}
          formattedAmount={formatMoney(orderTotalCurrency, selectedCountry)}
          onSuccess={() => {
            const paidOrder = pendingOrder;
            const paidSession = gopayWalletSession;
            reusableOrderRef.current = null;
            setIsGopayWalletModalOpen(false);
            setGopayPreAttachedSdk(null);
            clearCart();
            navigate(
              `/payment/success?paymentId=${encodeURIComponent(paidSession?.id || '')}&orderNumber=${encodeURIComponent(paidOrder?.id || '')}&amount=${paidOrder?.total || 0}&provider=gopay`
            );
          }}
          onBefore3DSRedirect={() => {
            reusableOrderRef.current = null;
            if (pendingOrder && gopayWalletSession) {
              rememberCartForGateway({ orderNumber: pendingOrder.id, provider: 'gopay', paymentId: String(gopayWalletSession.id) });
            }
            setIsLeavingToGateway(true);
            clearCart();
          }}
          onFallbackRedirect={(gwUrl) => {
            reusableOrderRef.current = null;
            setIsGopayWalletModalOpen(false);
            setGopayPreAttachedSdk(null);
            leaveCheckoutTo(gwUrl, {
              orderNumber: pendingOrder?.id || '',
              provider: 'gopay',
              paymentId: gopayWalletSession ? String(gopayWalletSession.id) : undefined,
            });
          }}
          onClose={() => {
            setIsGopayWalletModalOpen(false);
            setGopayPreAttachedSdk(null);
            setIsProcessing(false);
          }}
        />
      </main>
    </div>
  );
};

export default CheckoutPage;
