-- Evidence odstoupení od smlouvy podaných online (§ 1830a občanského zákoníku).
-- Zapisuje jen server (service_role přes /api/send-email), číst může jen admin.
-- Migrace jde pustit opakovaně a funguje pro orders.id typu text i uuid.
BEGIN;

CREATE TABLE IF NOT EXISTS public.withdrawals (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number text NOT NULL,
    customer_name text NOT NULL,
    customer_email text NOT NULL,
    is_partial boolean NOT NULL DEFAULT false,
    partial_note text,
    bank_account text,
    submitted_at timestamptz NOT NULL DEFAULT now()
);

-- Vazba na objednávku, vyplní se jen při shodě čísla objednávky i e-mailu
DO $$
DECLARE
    order_id_type text;
BEGIN
    SELECT format_type(atttypid, atttypmod) INTO order_id_type
    FROM pg_attribute
    WHERE attrelid = 'public.orders'::regclass AND attname = 'id' AND NOT attisdropped;

    EXECUTE format(
        'ALTER TABLE public.withdrawals ADD COLUMN IF NOT EXISTS order_id %s REFERENCES public.orders(id) ON DELETE SET NULL',
        order_id_type
    );
END;
$$;

CREATE INDEX IF NOT EXISTS idx_withdrawals_order_id ON public.withdrawals (order_id);
CREATE INDEX IF NOT EXISTS idx_withdrawals_email_submitted ON public.withdrawals (customer_email, submitted_at DESC);

ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.withdrawals FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.withdrawals TO authenticated;
GRANT SELECT, INSERT ON public.withdrawals TO service_role;

DROP POLICY IF EXISTS "withdrawals_admin_select" ON public.withdrawals;
CREATE POLICY "withdrawals_admin_select" ON public.withdrawals
    FOR SELECT TO authenticated USING ((select public.is_admin()));

-- Příznak u objednávky. Stav objednávky se nemění, storno potvrzuje obsluha v CRM.
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS withdrawal_requested_at timestamptz;

COMMIT;
