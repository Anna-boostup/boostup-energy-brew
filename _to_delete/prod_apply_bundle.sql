-- ============================================================
-- BoostUp — produkční doplněk migrací (bezpečné, idempotentní)
-- Pořadí dle časové značky. Spustit v Supabase SQL editoru PROD.
-- Hardening + většina tabulek už na produkci JSOU (přeskočeno).
-- ============================================================

-- ============================================================
-- >>> 20260714000000_shipping_countries.sql
-- ============================================================
-- Doručovací země, měny a PÁSMOVÁ doprava (dle počtu lahví). JSON v app_settings, klíč shipping_countries.
-- CZ + SK zapnuté, ostatní připravené a vypnuté. Editovatelné v adminu (/admin/shipping).

INSERT INTO public.app_settings (key, value)
VALUES (
  'shipping_countries',
  '[
    {"code":"CZ","packetaCode":"cz","stripeCountry":"CZ","name":"Česká republika","nameEn":"Czech Republic","enabled":true,"currency":"CZK","currencySymbol":"Kč","stripeCurrency":"czk","rate":1,"rounding":1,"freeShippingThreshold":1500,"methods":{"personal":[{"maxBottles":null,"price":0}],"zasilkovna":[{"maxBottles":12,"price":79},{"maxBottles":36,"price":109},{"maxBottles":null,"price":139}],"courier":[{"maxBottles":6,"price":99},{"maxBottles":24,"price":139},{"maxBottles":null,"price":189}]}},
    {"code":"SK","packetaCode":"sk","stripeCountry":"SK","name":"Slovensko","nameEn":"Slovakia","enabled":true,"currency":"EUR","currencySymbol":"€","stripeCurrency":"eur","rate":0.040,"rounding":0.10,"freeShippingThreshold":60,"methods":{"zasilkovna":[{"maxBottles":12,"price":3.90},{"maxBottles":36,"price":5.90},{"maxBottles":null,"price":7.90}],"courier":[{"maxBottles":6,"price":4.90},{"maxBottles":24,"price":6.90},{"maxBottles":null,"price":8.90}]}},
    {"code":"PL","packetaCode":"pl","stripeCountry":"PL","name":"Polsko","nameEn":"Poland","enabled":false,"currency":"PLN","currencySymbol":"zł","stripeCurrency":"pln","rate":0.17,"rounding":1,"freeShippingThreshold":250,"methods":{"zasilkovna":[{"maxBottles":12,"price":19},{"maxBottles":36,"price":25},{"maxBottles":null,"price":32}],"courier":[{"maxBottles":6,"price":25},{"maxBottles":24,"price":32},{"maxBottles":null,"price":42}]}},
    {"code":"HU","packetaCode":"hu","stripeCountry":"HU","name":"Maďarsko","nameEn":"Hungary","enabled":false,"currency":"HUF","currencySymbol":"Ft","stripeCurrency":"huf","rate":16,"rounding":10,"freeShippingThreshold":24000,"methods":{"zasilkovna":[{"maxBottles":12,"price":1500},{"maxBottles":36,"price":2200},{"maxBottles":null,"price":2900}],"courier":[{"maxBottles":6,"price":1900},{"maxBottles":24,"price":2600},{"maxBottles":null,"price":3500}]}},
    {"code":"RO","packetaCode":"ro","stripeCountry":"RO","name":"Rumunsko","nameEn":"Romania","enabled":false,"currency":"RON","currencySymbol":"lei","stripeCurrency":"ron","rate":0.20,"rounding":1,"freeShippingThreshold":300,"methods":{"zasilkovna":[{"maxBottles":12,"price":22},{"maxBottles":36,"price":30},{"maxBottles":null,"price":40}],"courier":[{"maxBottles":6,"price":28},{"maxBottles":24,"price":38},{"maxBottles":null,"price":50}]}},
    {"code":"AT","packetaCode":"at","stripeCountry":"AT","name":"Rakousko","nameEn":"Austria","enabled":false,"currency":"EUR","currencySymbol":"€","stripeCurrency":"eur","rate":0.040,"rounding":0.10,"freeShippingThreshold":60,"methods":{"zasilkovna":[{"maxBottles":12,"price":4.90},{"maxBottles":36,"price":6.90},{"maxBottles":null,"price":8.90}],"courier":[{"maxBottles":6,"price":6.90},{"maxBottles":24,"price":8.90},{"maxBottles":null,"price":11.90}]}},
    {"code":"DE","packetaCode":"de","stripeCountry":"DE","name":"Německo","nameEn":"Germany","enabled":false,"currency":"EUR","currencySymbol":"€","stripeCurrency":"eur","rate":0.040,"rounding":0.10,"freeShippingThreshold":60,"methods":{"zasilkovna":[{"maxBottles":12,"price":4.90},{"maxBottles":36,"price":6.90},{"maxBottles":null,"price":8.90}],"courier":[{"maxBottles":6,"price":6.90},{"maxBottles":24,"price":8.90},{"maxBottles":null,"price":11.90}]}}
  ]'
)
ON CONFLICT (key) DO NOTHING;


-- ============================================================
-- >>> 20260724100000_recipe_basis.sql
-- ============================================================
-- Receptury: možnost zadat množství na várku (nejen na 1 lahvičku).
-- Additivní a bezpečné. Spustit v SQL editoru (DEV i PROD).
-- quantity_required zůstává; input_basis říká, zda je to na 1 ks nebo na várku;
-- batch_bottles = počet lahviček ve várce (jen když input_basis = 'batch').

ALTER TABLE public.recipe_rules
    ADD COLUMN IF NOT EXISTS input_basis text NOT NULL DEFAULT 'unit',
    ADD COLUMN IF NOT EXISTS batch_bottles integer;

ALTER TABLE public.recipe_rules DROP CONSTRAINT IF EXISTS recipe_rules_input_basis_chk;
ALTER TABLE public.recipe_rules
    ADD CONSTRAINT recipe_rules_input_basis_chk CHECK (input_basis IN ('unit','batch'));

ALTER TABLE public.recipe_rules DROP CONSTRAINT IF EXISTS recipe_rules_batch_bottles_chk;
ALTER TABLE public.recipe_rules
    ADD CONSTRAINT recipe_rules_batch_bottles_chk
    CHECK (input_basis <> 'batch' OR (batch_bottles IS NOT NULL AND batch_bottles > 0));


-- ============================================================
-- >>> 20260728120000_subscriptions_management.sql
-- ============================================================
-- =========================================================================
-- Subscriptions management — Fáze 1 (základ)
-- Rozšíření public.subscriptions o Stripe napojení, dopravu, expediční
-- datum a pole pro pravidla (změna 1×/kal. měsíc, min. 5 dní předem),
-- zrušení ke konci období a podporu předplatného hosta (bez profilu).
--
-- Aplikovat RUČNĚ v Supabase SQL editoru — NEJDŘÍV DEV, po ověření PROD.
-- Idempotentní (IF NOT EXISTS / DROP POLICY IF EXISTS).
-- =========================================================================

-- 0) Základní tabulka (kdyby ještě neexistovala)
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES public.profiles(id),
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','cancelled')),
    interval text NOT NULL CHECK (interval IN ('monthly','bimonthly')),
    product_handle text NOT NULL,
    quantity integer NOT NULL DEFAULT 1,
    next_delivery_date date,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- 1) Host bez profilu → user_id smí být NULL
ALTER TABLE public.subscriptions ALTER COLUMN user_id DROP NOT NULL;

-- 2) Nová pole
ALTER TABLE public.subscriptions
    ADD COLUMN IF NOT EXISTS stripe_subscription_id  text,
    ADD COLUMN IF NOT EXISTS stripe_customer_id      text,
    ADD COLUMN IF NOT EXISTS email                   text,
    ADD COLUMN IF NOT EXISTS shipping_method         text,
    ADD COLUMN IF NOT EXISTS shipping_price          numeric(10,2),
    ADD COLUMN IF NOT EXISTS shipping_currency       text DEFAULT 'CZK',
    ADD COLUMN IF NOT EXISTS delivery_info           jsonb,
    ADD COLUMN IF NOT EXISTS uses_global_date        boolean NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS current_period_end      timestamptz,
    ADD COLUMN IF NOT EXISTS cancel_at_period_end    boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS cancelled_at            timestamptz,
    ADD COLUMN IF NOT EXISTS last_shipping_change_at timestamptz,
    ADD COLUMN IF NOT EXISTS last_date_change_at     timestamptz;

-- 3) Indexy
CREATE UNIQUE INDEX IF NOT EXISTS subscriptions_stripe_sub_uidx
    ON public.subscriptions (stripe_subscription_id)
    WHERE stripe_subscription_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS subscriptions_email_idx  ON public.subscriptions (lower(email));
CREATE INDEX IF NOT EXISTS subscriptions_status_idx ON public.subscriptions (status);
CREATE INDEX IF NOT EXISTS subscriptions_user_idx   ON public.subscriptions (user_id);

-- 4) RLS
-- Uživatel: jen svá předplatná (čtení + úpravy)
DROP POLICY IF EXISTS "Users can view own subscriptions"   ON public.subscriptions;
DROP POLICY IF EXISTS "Users can update own subscriptions" ON public.subscriptions;
DROP POLICY IF EXISTS "Users can insert own subscriptions" ON public.subscriptions;
CREATE POLICY "Users can view own subscriptions"   ON public.subscriptions
    FOR SELECT USING ( auth.uid() = user_id );
CREATE POLICY "Users can update own subscriptions" ON public.subscriptions
    FOR UPDATE USING ( auth.uid() = user_id );

-- Admin: plná správa všech (i hostů)
DROP POLICY IF EXISTS "Admins manage subscriptions" ON public.subscriptions;
CREATE POLICY "Admins manage subscriptions" ON public.subscriptions
    FOR ALL USING ( (select public.is_admin()) ) WITH CHECK ( (select public.is_admin()) );

-- Pozn.: zakládání/aktualizaci předplatného dělá Stripe webhook přes service
-- role (obchází RLS). Uživatelský INSERT je proto odebrán.

-- 5) Komentáře
COMMENT ON COLUMN public.subscriptions.next_delivery_date   IS 'Datum odeslání zásilky (dispatch).';
COMMENT ON COLUMN public.subscriptions.uses_global_date     IS 'true = globální expediční den (admin); false = individuální datum zákazníka.';
COMMENT ON COLUMN public.subscriptions.shipping_price       IS 'Zamčená cena dopravy (grandfathering při zdražení).';
COMMENT ON COLUMN public.subscriptions.cancel_at_period_end IS 'Zrušení naplánované ke konci aktuálního období.';


-- ============================================================
-- >>> 20260728130000_subscriptions_items_invoice.sql
-- ============================================================
-- Subscriptions — fáze 1b: položky pro přepočet skladu + idempotence obnov
ALTER TABLE public.subscriptions
    ADD COLUMN IF NOT EXISTS items jsonb,
    ADD COLUMN IF NOT EXISTS last_invoice_id text;


-- ============================================================
-- >>> 20260728140000_link_guest_subscriptions.sql
-- ============================================================
-- Napárování předplatného hosta na účet při vzniku profilu (shoda e-mailu)
CREATE OR REPLACE FUNCTION public.link_guest_subscriptions()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    UPDATE public.subscriptions s
    SET user_id = NEW.id, updated_at = now()
    WHERE s.user_id IS NULL
      AND s.email IS NOT NULL
      AND NEW.email IS NOT NULL
      AND lower(s.email) = lower(NEW.email);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_link_guest_subscriptions ON public.profiles;
CREATE TRIGGER trg_link_guest_subscriptions
    AFTER INSERT ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.link_guest_subscriptions();


-- ============================================================
-- >>> 20260729120000_subscriptions_self_view_link.sql
-- ============================================================
-- Admin/zákazník musí vidět a spravovat i vlastní předplatné založené jako host (user_id NULL, shoda e-mailu).

-- 1) RLS: povolit čtení řádků podle e-mailu z JWT (i když user_id ještě není napárováno)
DROP POLICY IF EXISTS subscriptions_select_email ON public.subscriptions;
CREATE POLICY subscriptions_select_email ON public.subscriptions
    FOR SELECT USING ( email IS NOT NULL AND lower(email) = lower(auth.jwt() ->> 'email') );

-- 2) Self-heal: přihlášený uživatel si napáruje svá hostovská předplatná podle e-mailu
CREATE OR REPLACE FUNCTION public.link_my_subscriptions()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    UPDATE public.subscriptions s
    SET user_id = auth.uid(), updated_at = now()
    WHERE s.user_id IS NULL
      AND s.email IS NOT NULL
      AND lower(s.email) = lower(auth.jwt() ->> 'email');
END;
$$;

GRANT EXECUTE ON FUNCTION public.link_my_subscriptions() TO authenticated;


