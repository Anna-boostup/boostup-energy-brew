import React, { createContext, useContext, useReducer, useEffect, ReactNode, useMemo, useCallback, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { track } from '@vercel/analytics';
import { captureAndGetUtm, getOrCreateSessionId, isLocalAnalyticsHost } from '@/lib/utm';
import { useCookieConsent } from './CookieContext';
import { useAuth } from './AuthContext';

export type MixFlavorKey = string;

export type MixConfiguration = Partial<Record<MixFlavorKey, number>>;

export interface CartItem {
    id: string;
    name: string;
    price: number;
    quantity: number;
    flavor?: string;
    pack?: number;
    flavorMode?: 'single' | 'mix';
    image?: string;
    mixConfiguration?: MixConfiguration;
    subscriptionInterval?: 'monthly' | 'bimonthly';
    cartItemId?: string;
}

export const getCartItemId = (item: CartItem): string => {
    const sub = item.subscriptionInterval || 'onetime';
    const mix = item.mixConfiguration
        ? '-' +
          Object.entries(item.mixConfiguration)
              .filter(([, count]) => (count ?? 0) > 0)
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([k, count]) => `${k}${count}`)
              .join('-')
        : '';
    const flavorStr = item.flavor ? `-${item.flavor.replace(/\s+/g, '')}` : '';
    return `${item.id}${flavorStr}-${item.pack || ''}-${sub}${mix}`;
};

interface CartState {
    items: CartItem[];
}

type CartAction =
    | { type: 'ADD_TO_CART'; payload: CartItem }
    | { type: 'REMOVE_FROM_CART'; payload: string }
    | { type: 'UPDATE_QUANTITY'; payload: { id: string; quantity: number } }
    | { type: 'CLEAR_CART' }
    | { type: 'RESTORE_CART'; payload: CartItem[] };

interface CartContextType {
    cart: CartItem[];
    addToCart: (item: CartItem) => void;
    removeFromCart: (id: string) => void;
    updateQuantity: (id: string, quantity: number) => void;
    clearCart: () => void;
    /** Nahradí obsah košíku (obnova po nedokončené platbě). */
    restoreCart: (items: CartItem[]) => void;
    cartTotal: number;
    cartCount: number;
    discountAmount: number;
    appliedPromoCode: { code: string; discount: number } | null;
    applyPromoCode: (code: string) => Promise<boolean>;
    removePromoCode: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const cartReducer = (state: CartState, action: CartAction): CartState => {
    switch (action.type) {
        case 'ADD_TO_CART': {
            const itemWithCartId = {
                ...action.payload,
                cartItemId: action.payload.cartItemId || getCartItemId(action.payload)
            };
            const existingItemIndex = state.items.findIndex(
                item => item.cartItemId === itemWithCartId.cartItemId
            );
            if (existingItemIndex > -1) {
                const newItems = [...state.items];
                newItems[existingItemIndex].quantity += itemWithCartId.quantity;
                return { ...state, items: newItems };
            }
            return { ...state, items: [...state.items, itemWithCartId] };
        }

        case 'REMOVE_FROM_CART':
            return { ...state, items: state.items.filter(item => item.cartItemId !== action.payload) };

        case 'UPDATE_QUANTITY':
            return {
                ...state,
                items: state.items.map(item =>
                    item.cartItemId === action.payload.id ? { ...item, quantity: action.payload.quantity } : item
                )
            };

        case 'CLEAR_CART':
            return { ...state, items: [] };

        case 'RESTORE_CART':
            return {
                ...state,
                items: action.payload.map(item => ({ ...item, cartItemId: item.cartItemId || getCartItemId(item) })),
            };

        default:
            return state;
    }
};

export const CartProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [state, dispatch] = useReducer(cartReducer, { items: [] }, (initial) => {
        const localData = localStorage.getItem('boostup_cart');
        if (localData) {
            try {
                const parsed = JSON.parse(localData) as CartItem[];
                const migrated = parsed.map(item => ({
                    ...item,
                    cartItemId: item.cartItemId || getCartItemId(item)
                }));
                return { items: migrated };
            } catch {
                return initial;
            }
        }
        return initial;
    });

    const [appliedPromoCode, setAppliedPromoCode] = useState<{ code: string; discount: number } | null>(null);
    const { consent } = useCookieConsent();

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            localStorage.setItem('boostup_cart', JSON.stringify(state.items));
        }, 500); // Debounce storage updates
        return () => clearTimeout(timeoutId);
    }, [state.items]);

    // Load promo code from session storage if exists
    useEffect(() => {
        const savedCode = sessionStorage.getItem('boostup_promo');
        if (savedCode) {
            setAppliedPromoCode(JSON.parse(savedCode));
        }
    }, []);

    const { profile } = useAuth();

    // Auto-apply personal promo code from profile
    useEffect(() => {
        if (profile?.assigned_promo_code && !appliedPromoCode) {
            // Silently apply the code if it's assigned to the user
            applyPromoCode(profile.assigned_promo_code, true);
        }
    }, [profile?.assigned_promo_code, !!appliedPromoCode]);

    const addToCart = useCallback((item: CartItem) => {
        dispatch({ type: 'ADD_TO_CART', payload: item });
        
        // Tracking: Vercel Analytics
        track('add_to_cart', {
            id: item.id,
            name: item.name,
            flavor: item.flavor || 'mix',
            pack: item.pack || 1,
            price: item.price
        });

        // Tracking: Native CRM Funnel (Supabase analytics_events)
        if (typeof window !== 'undefined' && supabase && !isLocalAnalyticsHost(window.location.hostname)) {
            const sessionId = getOrCreateSessionId();
            const utm = captureAndGetUtm(window.location.search);
            void supabase
                .from('analytics_events')
                .insert({
                    event_type: 'add_to_cart',
                    page_path: window.location.pathname || '/',
                    session_id: sessionId,
                    metadata: {
                        itemId: item.id,
                        itemName: item.name,
                        flavor: item.flavor || 'mix',
                        pack: item.pack || 1,
                        price: item.price,
                        userAgent: navigator.userAgent,
                        referrer: document.referrer,
                        ...(utm ? { utm } : {}),
                        timestamp: new Date().toISOString(),
                    },
                })
                .then(({ error }) => {
                    if (error) console.warn('Cart analytics error:', error.message);
                });
        }

        // Tracking: Google Analytics 4
        if (typeof window !== 'undefined' && (window as any).gtag) {
            (window as any).gtag('event', 'add_to_cart', {
                items: [{
                    item_id: item.id,
                    item_name: item.name,
                    price: item.price,
                    quantity: 1
                }]
            });
        }

        // Tracking: Meta Pixel (Facebook)
        if (consent?.marketing && typeof window !== 'undefined' && (window as any).fbq) {
            (window as any).fbq('track', 'AddToCart', {
                content_name: item.name,
                content_category: 'Energy Brew',
                content_ids: [item.id],
                content_type: 'product',
                value: item.price,
                currency: 'CZK'
            });
        }
    }, [consent?.marketing]);

    const removeFromCart = useCallback((id: string) => {
        dispatch({ type: 'REMOVE_FROM_CART', payload: id });
    }, []);

    const updateQuantity = useCallback((id: string, quantity: number) => {
        dispatch({ type: 'UPDATE_QUANTITY', payload: { id, quantity } });
    }, []);

    const clearCart = useCallback(() => {
        dispatch({ type: 'CLEAR_CART' });
    }, []);

    const restoreCart = useCallback((items: CartItem[]) => {
        dispatch({ type: 'RESTORE_CART', payload: items });
    }, []);

    const applyPromoCode = async (code: string, silent = false) => {
        try {
            if (!supabase) {
                console.error('CartContext: Supabase client not initialized. Cannot apply promo code.');
                return false;
            }

            const { data, error } = await supabase
                .from('promo_codes')
                .select('*')
                .eq('code', code.trim().toUpperCase())
                .eq('is_active', true)
                .single();

            if (error || !data) {
                if (!silent) toast.error('Neplatný nebo neaktivní slevový kód');
                return false;
            }

            if (data.max_uses != null && data.uses_count >= data.max_uses) {
                if (!silent) toast.error('Limit použití tohoto slevového kódu byl vyčerpán');
                return false;
            }

            const promo = { code: data.code, discount: data.discount_percent };
            setAppliedPromoCode(promo);
            sessionStorage.setItem('boostup_promo', JSON.stringify(promo));
            if (!silent) toast.success(`Sleva ${data.discount_percent}% byla uplatněna`);
            return true;
        } catch (err) {
            console.error('Error applying promo code:', err);
            return false;
        }
    };

    const removePromoCode = () => {
        setAppliedPromoCode(null);
        sessionStorage.removeItem('boostup_promo');
        toast.info('Slevový kód byl odebrán');
    };

    const { cartTotal, discountAmount } = useMemo(() => {
        let total = 0;
        let discount = 0;

        state.items.forEach(item => {
            const itemBaseTotal = item.price * item.quantity;
            let discountMultiplier = 1;
            
            if (item.subscriptionInterval) {
                discountMultiplier = 0.90;
            } else if (appliedPromoCode) {
                discountMultiplier = (100 - appliedPromoCode.discount) / 100;
            }

            const discountedPrice = item.subscriptionInterval ? Math.round(item.price * discountMultiplier) : item.price * discountMultiplier;
            total += discountedPrice * item.quantity;
            discount += (item.price - discountedPrice) * item.quantity;
        });

        return { 
            cartTotal: parseFloat(total.toFixed(2)), 
            discountAmount: parseFloat(discount.toFixed(2)) 
        };
    }, [state.items, appliedPromoCode]);

    const cartCount = useMemo(() => {
        return state.items.reduce((count, item) => count + item.quantity, 0)
    }, [state.items]);

    const value = useMemo(() => ({
        cart: state.items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        restoreCart,
        cartTotal,
        cartCount,
        discountAmount,
        appliedPromoCode,
        applyPromoCode,
        removePromoCode
    }), [state.items, addToCart, removeFromCart, updateQuantity, clearCart, restoreCart, cartTotal, cartCount, discountAmount, appliedPromoCode]);

    return (
        <CartContext.Provider value={value}>
            {children}
        </CartContext.Provider>
    );
};

export const useCart = () => {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
};
