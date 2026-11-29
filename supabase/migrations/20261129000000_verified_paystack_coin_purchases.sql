-- Credit coin packs only after server-side Paystack verification.

CREATE UNIQUE INDEX IF NOT EXISTS coin_transactions_payment_reference_idx
  ON public.coin_transactions ((metadata->>'reference'))
  WHERE kind = 'purchase' AND metadata ? 'reference';

CREATE OR REPLACE FUNCTION public.credit_verified_coin_pack(
  p_user_id UUID,
  p_pack_key TEXT,
  p_reference TEXT,
  p_amount_kobo INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_pack_key TEXT;
  v_coins INTEGER;
  v_expected_amount_kobo INTEGER;
  v_existing_user_id UUID;
  v_existing_pack_key TEXT;
  v_balance INTEGER;
BEGIN
  IF auth.role() IS DISTINCT FROM 'service_role' THEN
    RAISE EXCEPTION 'Service role required to credit a verified coin purchase.';
  END IF;
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'A user id is required to credit a verified purchase.';
  END IF;
  v_user_id := p_user_id;

  v_pack_key := lower(trim(p_pack_key));
  IF v_pack_key = 'starter' THEN
    v_coins := 10;
    v_expected_amount_kobo := 100000;
  ELSIF v_pack_key = 'boost' THEN
    v_coins := 50;
    v_expected_amount_kobo := 490000;
  ELSIF v_pack_key = 'pro' THEN
    v_coins := 100;
    v_expected_amount_kobo := 980000;
  ELSE
    RAISE EXCEPTION 'Unsupported coin pack key.';
  END IF;

  IF p_reference IS NULL OR length(trim(p_reference)) = 0 THEN
    RAISE EXCEPTION 'A Paystack payment reference is required.';
  END IF;
  IF p_amount_kobo IS DISTINCT FROM v_expected_amount_kobo THEN
    RAISE EXCEPTION 'Verified payment amount does not match the selected coin pack.';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(p_reference, 0));

  SELECT user_id, metadata->>'pack_key'
  INTO v_existing_user_id, v_existing_pack_key
  FROM public.coin_transactions
  WHERE kind = 'purchase'
    AND metadata->>'reference' = p_reference
  LIMIT 1;

  IF FOUND THEN
    IF v_existing_user_id <> v_user_id OR v_existing_pack_key <> v_pack_key THEN
      RAISE EXCEPTION 'Payment reference has already been processed.';
    END IF;
    SELECT coin_balance INTO v_balance
    FROM public.user_wallets
    WHERE user_id = v_user_id;
    RETURN jsonb_build_object('balance', v_balance, 'already_processed', true);
  END IF;

  INSERT INTO public.user_wallets (user_id, coin_balance)
  VALUES (v_user_id, 0)
  ON CONFLICT (user_id) DO NOTHING;

  UPDATE public.user_wallets
  SET coin_balance = coin_balance + v_coins,
      updated_at = now()
  WHERE user_id = v_user_id
  RETURNING coin_balance INTO v_balance;

  INSERT INTO public.coin_transactions (
    user_id,
    kind,
    reason,
    amount,
    balance_after,
    metadata
  )
  VALUES (
    v_user_id,
    'purchase',
    'coin_pack_' || v_pack_key,
    v_coins,
    v_balance,
    jsonb_build_object(
      'reference', p_reference,
      'pack_key', v_pack_key,
      'amount_kobo', p_amount_kobo
    )
  );

  RETURN jsonb_build_object('balance', v_balance, 'already_processed', false);
END;
$$;

CREATE OR REPLACE FUNCTION public.coin_purchase_credit_ready()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SET search_path = public, pg_temp
AS $$
  SELECT auth.role() = 'service_role';
$$;

REVOKE ALL ON FUNCTION public.purchase_coin_pack(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.coin_purchase_credit_ready() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.coin_purchase_credit_ready() TO service_role;
REVOKE ALL ON FUNCTION public.credit_verified_coin_pack(UUID, TEXT, TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.credit_verified_coin_pack(UUID, TEXT, TEXT, INTEGER) TO service_role;
