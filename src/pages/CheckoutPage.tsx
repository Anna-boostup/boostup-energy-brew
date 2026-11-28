// Force redeploy - Final Merged Production Version (Loveble Design + Development Logic)
import React, { useState, useEffect, useRef, useTransition } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { useCart } from '@/context/CartContext';
import { useShippingCountries } from '@/hooks/useShippingCountries';
import { convertPrice, formatMoney, getShippingCost, findCountry, bottlesInCart, DEFAULT_SHIPPING_COUNTRIES, type DeliveryMethodId } from '@/config/shipping';
import { useInventory, Order } from '@/context/InventoryContext';
import {
  ArrowLeft, ShoppingBag, CreditCard, Truck, CheckCircle,
  Loader2, Package, FileText, ChevronLeft, MapPin,
  Minus, Plus, Trash2, Lock, Sparkles, AlertCircle, X, UserPlus, Info
} from 'lucide-react';
import { motion } from 'framer-motion';
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { useSubscriptionDiscount } from "@/hooks/useSubscriptionDiscount";
import { Label } from "@/components/ui/label";
import { Button } from '@/components/ui/button';
import PacketaWidget from '@/components/PacketaWidget';
import { useToast } from '@/hooks/use-toast';
import { StripePaymentModal } from '@/components/stripe/StripePaymentModal';
import { loadStripe } from '@stripe/stripe-js';
import { Elements } from '@stripe/react-stripe-js';
import StripeExpressButtons from '@/components/stripe/StripeExpressButtons';
import { Logo } from '@/components/boostup/Logo';
import '@/styles/boostup-home.css';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '');

import bottleLemon from "@/assets/bottle-lemon.webp";
import bottleRed from "@/assets/bottle-red.webp";
import bottleSilky from "@/assets/bottle-silky.webp";
const bottlesHero = "/hero-vse.webp";

const KNOWN_FLAVOR_KEYS = ['ginger', 'apple', 'currant', 'berry', 'lemon', 'red', 'silky'] as const;

const resolveFlavorKey = (raw?: string | null): string | null => {
  if (!raw) return null;
  const lower = raw.toLowerCase();
  return KNOWN_FLAVOR_KEYS.find(k => lower.includes(k)) || null;
};

const getFallbackImage = (item: any) => {
  if (item.flavorMode === 'mix') return '/boostup/boostup-four-bottles-cropped.png';
  const key = resolveFlavorKey(item.flavor) || resolveFlavorKey(item.name);
  if (key === 'ginger') return '/boostup/bottle-ginger-v2.webp';
  if (key === 'apple') return '/boostup/bottle-apple-v2.webp';
  if (key === 'currant') return '/boostup/bottle-currant-v2.webp';
  if (key === 'berry') return '/boostup/bottle-berry-v2.webp';
  if (key === 'lemon') return bottleLemon;
  if (key === 'red') return bottleRed;
  if (key === 'silky') return bottleSilky;
  return bottlesHero;
};

const resolveCartItemImage = (item: any) => {
  if (
    typeof item?.image === 'string' &&
    (item.image.startsWith('/boostup/') || item.image.startsWith('http') || item.image.startsWith('data:'))
  ) {
    return item.image;
  }
  return getFallbackImage(item);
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

import { useContent } from '@/context/ContentContext';
import { trackBeginCheckout } from '@/lib/analytics';

const CheckoutInfoTip = ({ text }: { text: string }) => (
    <Tooltip>
        <TooltipTrigger asChild>
            <button type="button" tabIndex={-1} aria-label="Nápověda" className="opacity-60 hover:opacity-100 transition-opacity align-middle inline-flex items-center justify-center min-w-[24px] min-h-[24px]">
                <Info className="w-3 h-3 inline" />
            </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-[260px] text-xs leading-relaxed">{text}</TooltipContent>
    </Tooltip>
);

const CheckoutPage = () => {
  const { content } = useContent();
  const isSalesEnabled = content.isSalesEnabled !== false;
  const { cart, cartTotal, discountAmount, appliedPromoCode, applyPromoCode, removePromoCode, clearCart } = useCart();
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
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<Order | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [isStripeModalOpen, setIsStripeModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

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
    // Billing fields
    isCompany: false,
    companyName: '',
    ico: '',
    dic: '',
    billingStreet: '',
    billingHouseNumber: '',
    billingCity: '',
    billingZip: '',

    deliveryMethod: 'personal',
    packetaPointId: '',
    paymentMethod: '',
    subMethod: '',
    createAccount: false,
    password: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // U předplatného předzaškrtneme založení účtu (host to může odškrtnout).
  // Efekt (ne init) kvůli async hydrataci košíku — nastaví se jednou, až hasSubscription zesílí na true.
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
  const shippingCostCurrency = getShippingCost(selectedCountry, formData.deliveryMethod as DeliveryMethodId, totalBottles, convertedSubtotal, freeByRule);
  const orderTotalCurrency = convertedSubtotal + shippingCostCurrency;
  const shippingCostCzk = selectedCountry.rate > 0 ? Math.round(shippingCostCurrency / selectedCountry.rate) : shippingCostCurrency;
  useEffect(() => {
    const avail = (['personal', 'zasilkovna', 'courier'] as DeliveryMethodId[]).filter(m => selectedCountry.methods[m] !== undefined && selectedCountry.methods[m] !== null);
    if (avail.length > 0 && !avail.includes(formData.deliveryMethod as DeliveryMethodId)) {
      setFormData(prev => ({ ...prev, deliveryMethod: avail[0], packetaPointId: '' }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deliveryCountry]);

  // Dynamically set checkout page title to look cleaner in Google Pay/Apple Pay sheet
  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'BoostUp Energy';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  // Track Begin Checkout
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

    // Immediately pre-fill guaranteed email to prevent UI race conditions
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
        // Parse full name
        const names = (data.full_name || '').split(' ');
        const firstName = names[0] || '';
        const lastName = names.slice(1).join(' ') || '';

        const addr = data.address || {};
        const delivery = addr.delivery || {};
        const billing = addr.billing || {};

        setFormData(prev => ({
          ...prev,
          firstName: firstName,
          lastName: lastName,
          email: data.email || user.email || prev.email,
          phone: delivery.phone || prev.phone,
          street: delivery.street || '',
          houseNumber: delivery.houseNumber || '',
          city: delivery.city || '',
          zip: delivery.zip || '',

          isCompany: billing.isCompany === true,
          companyName: billing.company || '',
          ico: billing.ico || '',
          dic: billing.dic || '',
          billingStreet: billing.street || '',
          billingHouseNumber: billing.houseNumber || '',
          billingCity: billing.city || '',
          billingZip: billing.zip || ''
        }));

        if (billing.isSame !== undefined) {
          setBillingSameAsDelivery(billing.isSame);
        }
      }
    };

    fetchProfile();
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
            cart: cart,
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 0. Field Validation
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
      paymentMethod: 'Způsob platby'
    };

    const missingFields: string[] = [];
    const newErrors: Record<string, string> = {};

    requiredFields.forEach(field => {
      const value = formData[field];
      if (field === 'phone') {
        // Check if phone has more than just the prefix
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
      return;
    }

    // Calculate total required bottles per base flavor (supports both 4 new flavors and 3 legacy flavors)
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
          // Stock is tracked at bottle level; multiply packs × pack size
          requiredStock[flavorKey] = (requiredStock[flavorKey] || 0) + item.quantity * (item.pack ?? 1);
        }
      }
    });

    // 1. Stock Check (bottle level per flavor, enforced for SKUs registered in Supabase inventory)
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
    let currentUser = user;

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
          currentUser = authData.user;
          const profileData = {
            id: authData.user.id,
            email: formData.email,
            full_name: `${formData.firstName} ${formData.lastName}`,
            account_type: formData.isCompany ? 'company' : 'personal',
            address: {
              delivery: {
                phone: formData.phone,
                street: formData.street,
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

      const orderNumber = `BUP${Math.floor(Date.now() / 1000)}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;

      // 2. Decrement Stock (only for SKUs tracked in Supabase inventory)
      for (const [flavor, amount] of Object.entries(requiredStock)) {
        if (amount > 0 && products.some(p => p.sku === flavor)) {
          await decrementStock(flavor, amount);
        }
      }

      const shippingCost = shippingCostCzk;

      // 3. Create Order Record
      const newOrder: Order = {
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
          billingSameAsDelivery: billingSameAsDelivery,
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

      // Vytváření štítků přesunuto do webhooků po úspěšném zaplacení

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

      const isSubscription = cart.some(item => item.subscriptionInterval);
      
      // Manual Bank Transfer
      if (formData.paymentMethod === 'transfer_manual') {
        clearCart();
        const finalTotal = cartTotal + shippingCost;
        sendOrderConfirmationEmail(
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
            clearCart();
            window.location.href = stripeData.url;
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

      // GoPay (FOR REGULAR CARD/FAST TRANSFER)
      setPendingOrder(newOrder);
      setIsRedirecting(true);
      try {
        const gopayRes = await fetch('/api/create-gopay-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderNumber: newOrder.id,
            customerEmail: formData.email,
            customerName: `${formData.firstName} ${formData.lastName}`.trim(),
            total: newOrder.total,
            items: newOrder.items.map(item => ({
              ...item,
              // eslint-disable-next-line no-control-regex
              name: item.name.replace(/[^\x00-\xFF\u0100-\u017F]/g, '').trim()
            }))
          }),
        });

        const gopayData = await gopayRes.json();
        if (gopayRes.ok && gopayData.gw_url && gopayData.id) {
          // Store GoPay payment ID in the order metadata for sync
          const { supabase } = await import('@/lib/supabase');
          await supabase.from('orders').update({
            delivery_info: {
              ...newOrder.delivery_info,
              gopayPaymentId: gopayData.id
            }
          }).eq('id', newOrder.id);
          
          clearCart();
          window.location.href = gopayData.gw_url;
          return;
        } else {
          throw new Error(gopayData.error || 'Nepodařilo se vytvořit GoPay platbu');
        }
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
    `w-full min-w-0 rounded-[14px] border-2 px-4 py-3.5 bg-bu-cream/55 text-forest-deep font-semibold placeholder:text-forest-deep/45 outline-none transition-colors ${
      hasError
        ? 'border-destructive bg-destructive/5 ring-2 ring-destructive/20'
        : 'border-forest/35 focus:border-forest focus:bg-white hover:border-forest/60'
    }`;

  return (
    <main className="boostup-v2 min-h-screen bg-bu-cream text-forest-deep pb-16">
      {/* Top Checkout Bar */}
      <header className="sticky top-0 z-30 border-b-2 border-forest bg-bu-cream/95 backdrop-blur-md">
        <div className="container mx-auto px-4 max-w-7xl h-[70px] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="BoostUp — zpět na úvodní stránku"
            className="inline-flex items-center shrink-0 focus:outline-none"
          >
            <Logo className="h-6 sm:h-7 text-forest" />
          </button>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => navigate('/', { replace: true, state: { openCart: true } })}
              className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full border-2 border-forest bg-white/85 px-3 sm:px-4 py-2 text-[11px] font-extrabold uppercase text-forest-deep hover:bg-bu-lime transition-colors"
            >
              <ArrowLeft size={14} className="shrink-0" />
              <span className="truncate max-w-[120px] sm:max-w-none">{content.checkout.backToCart}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                clearCart();
                navigate('/', { replace: true });
              }}
              aria-label="Zrušit objednávku"
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-wine/40 bg-wine/10 px-3 sm:px-4 py-2 text-[11px] font-extrabold uppercase text-wine hover:bg-wine hover:text-bu-cream transition-colors"
            >
              <X size={14} className="shrink-0" />
              <span className="hidden sm:inline">{content.checkout.cancelOrder}</span>
            </button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 max-w-7xl pt-8 sm:pt-12">
        <div className="mb-8 sm:mb-12 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end">
          <div className="lg:col-span-8 min-w-0">
            <span className="tag bg-bu-lime text-forest-deep mb-4">
              <Lock className="w-3.5 h-3.5" /> Zabezpečená pokladna
            </span>
            <h1 className="display-md sm:text-5xl md:text-6xl font-extrabold text-forest leading-[1.18] uppercase">
              {content.checkout.titleLine1}{' '}
              <span className="inline-block bg-bu-lime text-forest-deep px-[0.32em] pt-[0.22em] pb-[0.1em] leading-none rounded-[14px] border-2 border-forest-deep align-baseline">
                {content.checkout.titleLine2}
              </span>
            </h1>
            <p className="text-forest-deep/75 mt-3 font-semibold uppercase tracking-wider text-xs">
              {content.checkout.subTitle}
            </p>
          </div>

          <div className="lg:col-span-4 flex lg:justify-end">
            <div className="w-full sm:w-auto flex items-center gap-4 bg-white/85 border-2 border-forest p-4 rounded-card shadow-[4px_4px_0_0_#3A572C]">
              <div className="flex -space-x-2 shrink-0">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className={`w-9 h-9 rounded-full border-2 border-forest-deep flex items-center justify-center text-xs font-extrabold ${
                      i === 1
                        ? 'bg-bu-lime text-forest-deep'
                        : i === 2
                          ? 'bg-forest text-bu-cream'
                          : 'bg-bu-cream text-forest-deep'
                    }`}
                  >
                    {i === 1 ? <CheckCircle className="w-4 h-4 text-forest-deep" /> : i}
                  </div>
                ))}
              </div>
              <div className="text-left min-w-0">
                <div className="text-[10px] font-extrabold text-forest uppercase tracking-wider leading-none">
                  {content.checkout.steps.stepCount}
                </div>
                <div className="text-xs font-extrabold text-forest-deep uppercase mt-1 truncate">
                  {content.checkout.steps.confirmation}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form Side */}
          <div className="min-w-0 lg:col-span-8 space-y-6">
            {/* Express Checkout Section */}
            <Elements stripe={stripePromise}>
              <StripeExpressButtons />
            </Elements>

            <form onSubmit={handleSubmit} className="space-y-6 min-w-0">
              {/* 1. Personal Info */}
              <div className="bg-white/85 rounded-card p-5 sm:p-8 border-2 border-forest shadow-[6px_6px_0_0_#3A572C] min-w-0">
                <div className="flex flex-wrap justify-between items-start gap-4 mb-6 sm:mb-8">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="w-10 h-10 rounded-[12px] border-2 border-forest-deep bg-bu-lime text-forest-deep flex items-center justify-center shrink-0">
                      <Truck className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-xl sm:text-2xl font-extrabold text-forest uppercase leading-tight break-words">
                        {content.checkout.personalInfo.title}
                      </h2>
                      <p className="text-xs text-forest-deep/70 font-semibold uppercase tracking-wider mt-1">
                        {content.checkout.personalInfo.description}
                      </p>
                    </div>
                  </div>

                  <div className="inline-flex flex-wrap bg-bu-cream p-1 rounded-full border-2 border-forest gap-1">
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, isCompany: false }))}
                      className={`px-4 sm:px-5 py-2 rounded-full text-[11px] font-extrabold uppercase tracking-wider transition-colors ${
                        !formData.isCompany
                          ? 'bg-forest text-bu-lime'
                          : 'text-forest-deep/75 hover:text-forest-deep'
                      }`}
                    >
                      {content.checkout.personalInfo.mode_personal}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, isCompany: true }))}
                      className={`px-4 sm:px-5 py-2 rounded-full text-[11px] font-extrabold uppercase tracking-wider transition-colors ${
                        formData.isCompany
                          ? 'bg-forest text-bu-lime'
                          : 'text-forest-deep/75 hover:text-forest-deep'
                      }`}
                    >
                      {content.checkout.personalInfo.mode_company}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 min-w-0">
                  {formData.isCompany && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="md:col-span-2 grid grid-cols-1 md:grid-cols-4 gap-5 p-5 rounded-card bg-bu-lime/25 border-2 border-forest/30 mb-1 min-w-0"
                    >
                      <div className="md:col-span-2 space-y-1.5 min-w-0">
                        <label htmlFor="companyName" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                          {content.checkout.personalInfo.companyName} *
                        </label>
                        <input
                          name="companyName"
                          id="companyName"
                          value={formData.companyName}
                          onChange={handleChange}
                          placeholder="Např. BoostUp Energy s.r.o."
                          className={inputClass(errors.companyName)}
                        />
                      </div>
                      <div className="space-y-1.5 min-w-0">
                        <label htmlFor="ico" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                          {content.checkout.personalInfo.ico} *
                        </label>
                        <input
                          name="ico"
                          id="ico"
                          value={formData.ico}
                          onChange={handleChange}
                          placeholder="12345678"
                          className={inputClass(errors.ico)}
                        />
                      </div>
                      <div className="space-y-1.5 min-w-0">
                        <label htmlFor="dic" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                          {content.checkout.personalInfo.dic}
                        </label>
                        <input
                          name="dic"
                          id="dic"
                          value={formData.dic}
                          onChange={handleChange}
                          placeholder="CZ12345678"
                          className={inputClass()}
                        />
                      </div>
                    </motion.div>
                  )}

                  <div className="space-y-1.5 min-w-0">
                    <label htmlFor="firstName" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                      {content.checkout.personalInfo.firstName} *
                    </label>
                    <input
                      name="firstName"
                      id="firstName"
                      autoComplete="given-name"
                      value={formData.firstName}
                      onChange={handleChange}
                      placeholder="Jan"
                      className={inputClass(errors.firstName)}
                    />
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <label htmlFor="lastName" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                      {content.checkout.personalInfo.lastName} *
                    </label>
                    <input
                      name="lastName"
                      id="lastName"
                      autoComplete="family-name"
                      value={formData.lastName}
                      onChange={handleChange}
                      placeholder="Novák"
                      className={inputClass(errors.lastName)}
                    />
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <label htmlFor="email" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                      {content.checkout.personalInfo.email} *
                    </label>
                    <input
                      type="email"
                      name="email"
                      id="email"
                      autoComplete="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="jan.novak@seznam.cz"
                      className={inputClass(errors.email)}
                    />
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <label htmlFor="phone" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                      {content.checkout.personalInfo.phone} *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      id="phone"
                      autoComplete="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      className={inputClass(errors.phone)}
                    />
                  </div>

                  {hasSubscription && !user && (
                    <div className="md:col-span-2 rounded-card border-2 border-forest bg-bu-lime/30 p-5 space-y-4 min-w-0">
                      <div className="flex items-start gap-3">
                        <UserPlus className="w-5 h-5 text-forest shrink-0 mt-0.5" />
                        <div className="text-sm min-w-0">
                          <div className="font-extrabold text-forest-deep uppercase">Doporučujeme založit účet</div>
                          <p className="text-forest-deep/80 mt-1 leading-relaxed">
                            U předplatného jen s účtem půjde měnit dopravu, termín odeslání a předplatné spravovat či zrušit. Bez účtu to nepůjde.
                          </p>
                        </div>
                      </div>
                      <label className="flex items-center gap-3 cursor-pointer">
                        <Checkbox
                          aria-label="Vytvořit účet k tomuto e-mailu"
                          className="w-6 h-6 border-2 border-forest data-[state=checked]:bg-forest data-[state=checked]:border-forest data-[state=checked]:text-bu-lime"
                          checked={formData.createAccount}
                          onCheckedChange={(v) => setFormData(prev => ({ ...prev, createAccount: !!v }))}
                        />
                        <span className="text-sm font-bold text-forest-deep">Vytvořit účet k tomuto e-mailu</span>
                      </label>
                      {formData.createAccount && (
                        <div className="space-y-1.5">
                          <label htmlFor="password" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                            Heslo pro účet *
                          </label>
                          <input
                            type="password"
                            name="password"
                            id="password"
                            autoComplete="new-password"
                            value={formData.password}
                            onChange={handleChange}
                            placeholder="min. 8 znaků"
                            className={inputClass()}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-6 gap-5 sm:gap-6 min-w-0">
                    <div className="sm:col-span-4 space-y-1.5 min-w-0">
                      <label htmlFor="street" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                        Ulice *
                      </label>
                      <input
                        name="street"
                        id="street"
                        autoComplete="address-line1"
                        value={formData.street}
                        onChange={handleChange}
                        placeholder="Vodní"
                        className={inputClass(errors.street)}
                      />
                    </div>
                    <div className="sm:col-span-2 space-y-1.5 min-w-0">
                      <label htmlFor="houseNumber" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                        {content.checkout.address.houseNumber} *
                      </label>
                      <input
                        name="houseNumber"
                        id="houseNumber"
                        autoComplete="address-line2"
                        value={formData.houseNumber}
                        onChange={handleChange}
                        placeholder="12/A"
                        className={inputClass(errors.houseNumber)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5 min-w-0">
                    <label htmlFor="city" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                      {content.checkout.address.city} *
                    </label>
                    <input
                      name="city"
                      id="city"
                      autoComplete="address-level2"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="Praha"
                      className={inputClass(errors.city)}
                    />
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <label htmlFor="zip" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                      {content.checkout.address.zip} *
                    </label>
                    <input
                      name="zip"
                      id="zip"
                      autoComplete="postal-code"
                      value={formData.zip}
                      onChange={handleChange}
                      placeholder="110 00"
                      className={inputClass(errors.zip)}
                    />
                  </div>
                </div>
              </div>

              {/* 2. Billing Address */}
              <div className="bg-white/85 rounded-card p-5 sm:p-8 border-2 border-forest shadow-[6px_6px_0_0_#3A572C] min-w-0">
                <div className="flex flex-wrap justify-between items-center gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="w-10 h-10 rounded-[12px] border-2 border-forest-deep bg-bu-lime text-forest-deep flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </span>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-forest uppercase leading-tight break-words">
                      {content.checkout.address.title}
                    </h2>
                  </div>

                  <div className="flex items-center space-x-3 bg-bu-cream px-4 py-2.5 rounded-full border-2 border-forest/40 min-w-0">
                    <Checkbox
                      id="billingSame"
                      aria-label={content.checkout.address.billingSame}
                      checked={billingSameAsDelivery}
                      onCheckedChange={(checked) => setBillingSameAsDelivery(checked as boolean)}
                      className="w-5 h-5 shrink-0 border-2 border-forest data-[state=checked]:bg-forest data-[state=checked]:border-forest data-[state=checked]:text-bu-lime"
                    />
                    <Label htmlFor="billingSame" className="font-extrabold cursor-pointer text-xs uppercase tracking-wider text-forest-deep break-words min-w-0">
                      {content.checkout.address.billingSame}
                    </Label>
                  </div>
                </div>

                {!billingSameAsDelivery && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="space-y-5 pt-6 mt-6 border-t-2 border-forest/15 min-w-0"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 min-w-0">
                      <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-6 gap-5 min-w-0">
                        <div className="sm:col-span-4 space-y-1.5 min-w-0">
                          <label htmlFor="billingStreet" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                            {content.checkout.address.street}
                          </label>
                          <input
                            name="billingStreet"
                            id="billingStreet"
                            value={formData.billingStreet}
                            onChange={handleChange}
                            className={inputClass()}
                          />
                        </div>
                        <div className="sm:col-span-2 space-y-1.5 min-w-0">
                          <label htmlFor="billingHouseNumber" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                            {content.checkout.address.houseNumber} *
                          </label>
                          <input
                            name="billingHouseNumber"
                            id="billingHouseNumber"
                            value={formData.billingHouseNumber}
                            onChange={handleChange}
                            className={inputClass(errors.billingHouseNumber)}
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5 min-w-0">
                        <label htmlFor="billingCity" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                          {content.checkout.address.city} *
                        </label>
                        <input
                          name="billingCity"
                          id="billingCity"
                          value={formData.billingCity}
                          onChange={handleChange}
                          className={inputClass(errors.billingCity)}
                        />
                      </div>
                      <div className="space-y-1.5 min-w-0">
                        <label htmlFor="billingZip" className="text-[11px] font-extrabold text-forest uppercase tracking-wider ml-1">
                          {content.checkout.address.zip} *
                        </label>
                        <input
                          name="billingZip"
                          id="billingZip"
                          value={formData.billingZip}
                          onChange={handleChange}
                          className={inputClass(errors.billingZip)}
                        />
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* 3. Delivery Method */}
              <div className="bg-white/85 rounded-card p-5 sm:p-8 border-2 border-forest shadow-[6px_6px_0_0_#3A572C] min-w-0">
                <div className="flex items-center gap-3.5 mb-6 sm:mb-8">
                  <span className="w-10 h-10 rounded-[12px] border-2 border-forest-deep bg-bu-lime text-forest-deep flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5" />
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-forest uppercase leading-tight break-words">
                    {content.checkout.delivery.title}
                  </h2>
                </div>

                {activeCountries.length > 1 && (
                  <div className="mb-6">
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-forest mb-2">
                      Země doručení
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {activeCountries.map((ac) => (
                        <button
                          key={ac.code}
                          type="button"
                          onClick={() => setDeliveryCountry(ac.code)}
                          className={`px-4 py-2 rounded-full border-2 text-xs font-extrabold uppercase transition-all ${
                            selectedCountry.code === ac.code
                              ? 'border-primary bg-bu-lime text-forest-deep shadow-[2px_2px_0_0_#1F3516]'
                              : 'border-forest/30 bg-bu-cream/60 text-forest-deep hover:border-forest'
                          }`}
                        >
                          {ac.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
                  {[
                    { id: 'personal', name: 'Osobní vyzvednutí', desc: 'Brno (Mendelu)', icon: <MapPin className="w-5 h-5" /> },
                    { id: 'zasilkovna', name: 'Zásilkovna', desc: 'Výdejní místo', icon: <Box className="w-5 h-5" /> },
                    { id: 'courier', name: 'Kurýr', desc: 'Doručení na adresu', icon: <Truck className="w-5 h-5" /> }
                  ]
                    .filter((method) => selectedCountry.methods[method.id as DeliveryMethodId] !== undefined && selectedCountry.methods[method.id as DeliveryMethodId] !== null)
                    .map((method) => {
                      const active = formData.deliveryMethod === method.id;
                      return (
                        <button
                          key={method.id}
                          data-testid={`checkout-shipping-${method.id}`}
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, deliveryMethod: method.id }))}
                          className={`relative min-w-0 p-5 rounded-card border-2 text-center flex flex-col items-center justify-center transition-all group min-h-[136px] ${
                            active
                              ? 'border-primary bg-bu-lime/45 text-forest-deep shadow-[4px_4px_0_0_#1F3516]'
                              : 'border-forest/30 bg-bu-cream/50 text-forest-deep hover:border-forest hover:bg-bu-cream'
                          }`}
                        >
                          <div className="flex flex-col items-center gap-3">
                            <div
                              className={`w-11 h-11 rounded-[12px] border-2 flex items-center justify-center transition-colors ${
                                active
                                  ? 'bg-forest-deep text-bu-lime border-forest-deep'
                                  : 'bg-white text-forest border-forest/25 group-hover:border-forest'
                              }`}
                            >
                              {method.icon || <Package size={22} />}
                            </div>
                            <div>
                              <p className="font-extrabold uppercase text-sm leading-tight text-forest-deep">{method.name}</p>
                              <p className="text-[10px] font-bold text-forest-deep/70 uppercase tracking-wider mt-1">{method.desc}</p>
                            </div>
                          </div>
                          {active && <CheckCircle className="absolute top-3.5 right-3.5 w-5 h-5 text-forest-deep" />}
                        </button>
                      );
                    })}
                </div>

                {formData.deliveryMethod === 'zasilkovna' && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6">
                    {!selectedPoint ? (
                      <PacketaWidget
                        country={selectedCountry.packetaCode}
                        onPointSelected={(point: any) => {
                          setSelectedPoint(point);
                          setFormData(prev => ({ ...prev, packetaPointId: point.id }));
                        }}
                      />
                    ) : (
                      <div className="bg-bu-lime/30 rounded-card p-5 border-2 border-forest flex flex-wrap justify-between items-center gap-4">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-11 h-11 rounded-[12px] bg-forest-deep border-2 border-forest-deep flex items-center justify-center text-bu-lime shrink-0">
                            <MapPin size={22} />
                          </div>
                          <div className="min-w-0" data-sentry-mask>
                            <p className="text-[10px] font-extrabold text-forest uppercase tracking-wider">
                              {content.checkout.delivery.pickupPoint}
                            </p>
                            <p className="font-extrabold text-base sm:text-lg leading-tight text-forest-deep break-words">
                              {selectedPoint.name}
                            </p>
                            <p className="text-xs font-semibold text-forest-deep/75 break-words">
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
                          className="rounded-full border-2 border-forest bg-white text-forest-deep font-extrabold uppercase text-[11px] tracking-wider hover:bg-wine hover:text-bu-cream hover:border-wine"
                        >
                          {content.checkout.delivery.changePoint}
                        </Button>
                      </div>
                    )}
                  </motion.div>
                )}
              </div>

              {/* 4. Payment Method */}
              <div className="bg-white/85 rounded-card p-5 sm:p-8 border-2 border-forest shadow-[6px_6px_0_0_#3A572C] min-w-0">
                <div className="flex items-center gap-3.5 mb-6 sm:mb-8">
                  <span className="w-10 h-10 rounded-[12px] border-2 border-forest-deep bg-bu-lime text-forest-deep flex items-center justify-center shrink-0">
                    <CreditCard className="w-5 h-5" />
                  </span>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-forest uppercase leading-tight break-words">
                    {content.checkout.payment.title}
                  </h2>
                </div>

                <div className="space-y-3.5 sm:space-y-4 min-w-0">
                  <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 sm:gap-4">
                    <PaymentMethodCard
                      id="card"
                      name={content.checkout.payment.method_card}
                      sub={hasSubscription ? 'Stripe Checkout' : content.checkout.payment.method_card_sub}
                      active={formData.paymentMethod === 'card'}
                      onClick={() => setFormData(prev => ({ ...prev, paymentMethod: 'card' }))}
                      icon={<CreditCard size={22} />}
                    />
                    <PaymentMethodCard
                      id="transfer_manual"
                      name={content.checkout.payment.method_bank}
                      sub={content.checkout.payment.method_bank_sub}
                      active={formData.paymentMethod === 'transfer_manual'}
                      onClick={() => setFormData(prev => ({ ...prev, paymentMethod: 'transfer_manual' }))}
                      icon={<FileText size={22} />}
                    />
                  </div>

                  <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-3 sm:gap-4">
                    <PaymentMethodCard
                      id="applepay"
                      name={content.checkout.payment.method_apple}
                      sub={content.checkout.payment.method_apple_sub}
                      active={formData.paymentMethod === 'applepay'}
                      onClick={() => setFormData(prev => ({ ...prev, paymentMethod: 'applepay' }))}
                      icon={
                        <svg className="w-5 h-5" viewBox="0 0 384 512" fill="currentColor">
                          <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.3 48.6-.7 90.4-84.3 103.6-119.3-37-14.8-62.8-49.1-62.7-91.3zM206.5 95.7c21.8-27 38.3-64.4 34.1-100.3-30.8 1.4-71.8 20.8-95 48.4-20.2 23.9-39.1 62-34 98.6 34.1 2.5 69.8-19.6 94.9-46.7z" />
                        </svg>
                      }
                    />
                    <PaymentMethodCard
                      id="googlepay"
                      name={content.checkout.payment.method_google}
                      sub={content.checkout.payment.method_google_sub}
                      active={formData.paymentMethod === 'googlepay'}
                      onClick={() => setFormData(prev => ({ ...prev, paymentMethod: 'googlepay' }))}
                      icon={
                        <svg className="w-5 h-5" viewBox="0 0 488 512" fill="currentColor">
                          <path d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z" />
                        </svg>
                      }
                    />
                  </div>
                </div>
              </div>
            </form>
          </div>

          {/* Sidebar Area */}
          <div className="min-w-0 lg:col-span-4 lg:sticky lg:top-24">
            <div className="relative min-w-0">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 translate-x-2 translate-y-2 rounded-card bg-bu-lime border-2 border-forest-deep hidden sm:block"
              />
              <div className="relative bg-forest-deep text-bu-cream rounded-card p-5 sm:p-8 border-2 border-forest-deep space-y-6 min-w-0">
                <h2 className="text-xl sm:text-2xl font-extrabold text-bu-cream flex items-center gap-3 uppercase border-b-2 border-bu-cream/15 pb-4">
                  <span className="w-9 h-9 rounded-[10px] bg-bu-lime text-forest-deep flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-5 h-5" />
                  </span>
                  <span>{content.checkout.summaryTitle}</span>
                </h2>

                <div className="space-y-4 max-h-[38vh] overflow-y-auto pr-1">
                  {cart.map(item => (
                    <div key={item.cartItemId || item.id} className="flex gap-3.5 items-center min-w-0">
                      <div className="w-14 h-14 sm:w-16 sm:h-16 bg-bu-cream rounded-[14px] flex-shrink-0 flex items-center justify-center p-1.5 border-2 border-bu-cream/30">
                        <img
                          src={resolveCartItemImage(item)}
                          alt={item.name}
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = getFallbackImage(item);
                          }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-extrabold text-xs sm:text-sm uppercase leading-tight text-bu-cream break-words">
                          {item.name}
                        </p>
                        <p className="text-[11px] text-bu-cream/80 font-bold uppercase tracking-wider mt-1">
                          {item.quantity}× {item.price} Kč
                        </p>
                      </div>
                      <div className="font-extrabold text-sm text-bu-lime shrink-0">
                        {item.price * item.quantity} Kč
                      </div>
                    </div>
                  ))}
                </div>

                {cart.some(item => item.subscriptionInterval) && !appliedPromoCode && (
                  <p className="text-[11px] text-bu-cream/80 font-semibold border-t border-bu-cream/15 pt-4">
                    Pozn.: Slevové kódy nelze kombinovat se slevou na předplatné.
                  </p>
                )}

                <div className="pt-5 space-y-3 border-t-2 border-bu-cream/15">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-bu-cream/85 uppercase font-bold text-[11px] tracking-wider">
                      {content.checkout.summary.subtotal}
                    </span>
                    <span className="font-bold text-bu-cream">
                      {formatMoney(convertPrice(cartTotal + discountAmount, selectedCountry), selectedCountry)}
                    </span>
                  </div>

                  {discountAmount > 0 && (
                    <div className="flex justify-between items-center text-bu-lime text-sm">
                      <span className="uppercase font-bold text-[11px] tracking-wider">
                        {content.checkout.summary.discount}
                      </span>
                      <span className="font-extrabold">
                        -{formatMoney(convertPrice(discountAmount, selectedCountry), selectedCountry)}
                      </span>
                    </div>
                  )}

                  <div className="flex justify-between items-center text-sm">
                    <span className="text-bu-cream/85 uppercase font-bold text-[11px] tracking-wider inline-flex items-center gap-1">
                      {content.checkout.summary.shipping}
                      <CheckoutInfoTip
                        text={
                          selectedCountry?.freeShippingThreshold
                            ? `Doprava zdarma při objednávce nad ${selectedCountry.freeShippingThreshold} ${selectedCountry.currency}. Jinak závisí na počtu lahví a zemi.`
                            : 'Cena dopravy závisí na počtu lahví a zemi.'
                        }
                      />
                    </span>
                    <span className={`font-extrabold ${shippingCostCurrency === 0 ? 'text-bu-lime' : 'text-bu-cream'}`}>
                      {shippingCostCurrency === 0
                        ? content.checkout.delivery.free
                        : formatMoney(shippingCostCurrency, selectedCountry)}
                    </span>
                  </div>

                  <div className="pt-5 border-t-2 border-bu-cream/20 flex flex-wrap justify-between items-end gap-2">
                    <div>
                      <span className="font-extrabold text-xl sm:text-2xl uppercase leading-none block text-bu-cream">
                        {content.checkout.summary.totalLabel}
                      </span>
                      <span className="text-[10px] text-bu-cream/80 font-bold uppercase tracking-wider mt-1 block">
                        {content.checkout.summary.totalWithVat}
                      </span>
                    </div>
                    <span className="text-2xl sm:text-3xl font-extrabold leading-none text-bu-lime">
                      {formatMoney(orderTotalCurrency, selectedCountry)}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-bu-cream/15">
                  <div className="flex items-start space-x-3 bg-forest/70 p-4 rounded-[16px] border-2 border-bu-cream/25">
                    <Checkbox
                      id="termsAccepted"
                      aria-label="Souhlasím s obchodními podmínkami a zásadami ochrany osobních údajů"
                      data-testid="checkout-terms"
                      checked={termsAccepted}
                      onCheckedChange={(checked) => setTermsAccepted(checked as boolean)}
                      className="w-5 h-5 shrink-0 border-2 border-bu-cream data-[state=checked]:bg-bu-lime data-[state=checked]:border-bu-lime data-[state=checked]:text-forest-deep mt-0.5"
                    />
                    <Label htmlFor="termsAccepted" className="text-xs text-bu-cream/95 leading-snug cursor-pointer flex-1 min-w-0 break-words">
                      Souhlasím s{' '}
                      <a
                        href="/obchodni-podminky"
                        className="text-bu-lime underline font-bold hover:opacity-85 transition-opacity"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Obchodními podmínkami
                      </a>{' '}
                      a beru na vědomí zpracování mých osobních údajů podle{' '}
                      <a
                        href="/ochrana-osobnich-udaju"
                        className="text-bu-lime underline font-bold hover:opacity-85 transition-opacity"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Zásad ochrany osobních údajů
                      </a>
                      . <span className="text-bu-lime font-extrabold">*</span>
                    </Label>
                  </div>
                </div>

                <Button
                  data-testid="checkout-submit-btn"
                  onClick={handleSubmit}
                  disabled={isProcessing || cart.length === 0 || !isSalesEnabled || !termsAccepted}
                  className={`w-full h-auto min-h-[72px] py-4 px-5 whitespace-normal !rounded-full border-2 border-forest-deep font-extrabold text-sm sm:text-base uppercase transition-all ${
                    !isSalesEnabled || !termsAccepted
                      ? 'bg-bu-cream/90 text-forest-deep/80 cursor-not-allowed shadow-none'
                      : 'cta-lead cta-lead-ember bg-bu-lime text-forest-deep hover:-translate-y-0.5 shadow-[0_5px_0_0_#0f1c0a]'
                  }`}
                >
                  {isProcessing ? (
                    <Loader2 className="animate-spin w-7 h-7" />
                  ) : (
                    <div className="flex flex-col items-center">
                      <span className="leading-tight text-center px-1 break-words">
                        {!isSalesEnabled
                          ? content.checkout.summary.salesDisabled
                          : !termsAccepted
                            ? 'Souhlaste s VOP pro odeslání'
                            : content.checkout.summary.submitButton}
                      </span>
                      <span className="text-[10px] tracking-wider opacity-85 mt-1 font-bold">
                        {!isSalesEnabled ? content.checkout.summary.salesDisabledSub : content.checkout.summary.submitButtonSub}
                      </span>
                    </div>
                  )}
                </Button>

                {!isSalesEnabled && (
                  <div className="p-4 rounded-[16px] bg-bu-cream text-wine border-2 border-wine flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-wine mt-0.5 shrink-0" />
                    <div className="space-y-1 text-left">
                      <p className="text-sm font-extrabold">{content.checkout.summary.salesDisabledAlert}</p>
                      <p className="text-xs font-medium">{content.checkout.summary.salesDisabledDesc}</p>
                    </div>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-center gap-2 text-bu-cream/75">
                  <Lock className="w-3.5 h-3.5 text-bu-lime" />
                  <span className="text-[10px] font-bold uppercase tracking-widest">Šifrovaný přenos SSL</span>
                </div>
              </div>
            </div>
          </div>
        </div>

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
      </div>
    </main>
  );
};

// --- Sub-components for better readability ---

const Box = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
    <path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" />
  </svg>
);

const PaymentMethodCard = ({ id, name, sub, active, onClick, icon }: any) => (
  <button
    data-testid={`checkout-payment-${id}`}
    type="button"
    onClick={onClick}
    className={`relative min-w-0 p-4 sm:p-5 rounded-card border-2 text-center transition-all group min-h-[124px] sm:min-h-[136px] flex flex-col items-center justify-center gap-2.5 ${
      active
        ? 'border-primary bg-bu-lime/45 text-forest-deep shadow-[4px_4px_0_0_#1F3516]'
        : 'border-forest/30 bg-bu-cream/50 text-forest-deep hover:border-forest hover:bg-bu-cream'
    }`}
  >
    <div
      className={`w-11 h-11 rounded-[12px] border-2 flex items-center justify-center transition-colors ${
        active
          ? 'bg-forest-deep text-bu-lime border-forest-deep'
          : 'bg-white text-forest border-forest/25 group-hover:border-forest'
      }`}
    >
      {icon}
    </div>
    <div className="min-w-0 px-1">
      <p className="font-extrabold uppercase text-xs sm:text-sm leading-tight text-forest-deep break-words">{name}</p>
      <p className="text-[10px] font-bold text-forest-deep/70 uppercase tracking-wider mt-1 break-words">{sub}</p>
    </div>
    {active && <CheckCircle className="absolute top-3.5 right-3.5 w-5 h-5 text-forest-deep" />}
  </button>
);

export default CheckoutPage;
