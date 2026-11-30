BEGIN;

-- Lock orders before promo_codes, matching the order-insertion lock order.
ALTER TABLE public.orders ADD COLUMN promo_discount_percent integer;

ALTER TABLE public.promo_codes
    ADD COLUMN max_uses integer CHECK (max_uses > 0),
    ADD COLUMN uses_count integer NOT NULL DEFAULT 0 CHECK (uses_count >= 0);

UPDATE public.promo_codes AS promo
SET uses_count = history.total
FROM (
    SELECT upper(btrim(delivery_info->>'promoCode')) AS code, count(*)::integer AS total
    FROM public.orders
    WHERE nullif(btrim(delivery_info->>'promoCode'), '') IS NOT NULL
    GROUP BY 1
) AS history
WHERE promo.code = history.code;

UPDATE public.promo_codes SET max_uses = 100 WHERE code = 'LAUNCH';

CREATE FUNCTION public.enforce_order_promo_usage()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    requested_code text;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        IF NEW.promo_discount_percent IS DISTINCT FROM OLD.promo_discount_percent THEN
            RAISE EXCEPTION 'ORDER_PROMO_DISCOUNT_IMMUTABLE';
        END IF;
        RETURN NEW;
    END IF;

    requested_code := nullif(upper(btrim(NEW.delivery_info->>'promoCode')), '');

    IF TG_WHEN = 'BEFORE' THEN
        -- Ignore client-provided snapshots; NULL is reserved for legacy rows.
        NEW.promo_discount_percent := 0;
        IF requested_code IS NULL OR NOT EXISTS (
            SELECT 1
            FROM jsonb_array_elements(
                CASE WHEN jsonb_typeof(NEW.items::jsonb) = 'array'
                     THEN NEW.items::jsonb ELSE '[]'::jsonb END
            ) AS item
            WHERE nullif(item->>'subscriptionInterval', '') IS NULL
        ) THEN
            RETURN NEW;
        END IF;

        -- Keep the eligibility and discount stable until the AFTER trigger.
        SELECT discount_percent INTO NEW.promo_discount_percent
        FROM public.promo_codes
        WHERE code = requested_code AND is_active
          AND (max_uses IS NULL OR uses_count < max_uses)
        FOR NO KEY UPDATE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'PROMO_CODE_UNAVAILABLE';
        END IF;
        RETURN NEW;
    END IF;

    IF NEW.promo_discount_percent > 0 THEN
        -- Only count real inserts; a duplicate ignored by ON CONFLICT never gets here.
        -- The predicate also protects multi-row inserts at the limit.
        UPDATE public.promo_codes SET uses_count = uses_count + 1
        WHERE code = requested_code AND is_active
          AND (max_uses IS NULL OR uses_count < max_uses);
        IF NOT FOUND THEN
            RAISE EXCEPTION 'PROMO_CODE_UNAVAILABLE';
        END IF;
    END IF;
    RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_order_promo_usage() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER set_order_promo_discount
BEFORE INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.enforce_order_promo_usage();

CREATE TRIGGER count_order_promo_usage
AFTER INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.enforce_order_promo_usage();

CREATE TRIGGER protect_order_promo_discount
BEFORE UPDATE OF promo_discount_percent ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.enforce_order_promo_usage();

COMMIT;
