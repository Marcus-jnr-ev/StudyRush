-- Migration: 20261007000003_coin_wallets.sql
-- Description: Stage 5 wallet, coin packs, and server-authoritative spending layer.

CREATE TABLE IF NOT EXISTS public.user_wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  coin_balance INTEGER NOT NULL DEFAULT 5 CHECK (coin_balance >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.user_wallets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own wallet"
  ON public.user_wallets FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert their own wallet"
  ON public.user_wallets FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their own wallet"
  ON public.user_wallets FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.coin_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('bonus', 'purchase', 'spent', 'refund')),
  reason TEXT NOT NULL,
  amount INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.coin_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own coin history"
  ON public.coin_transactions FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "System can insert coin transactions"
  ON public.coin_transactions FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE OR REPLACE FUNCTION public.ensure_user_wallet()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_balance INTEGER;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to access the wallet.';
  END IF;

  INSERT INTO public.user_wallets (user_id, coin_balance)
  VALUES (v_user_id, 5)
  ON CONFLICT (user_id)
  DO NOTHING;

  SELECT coin_balance INTO v_balance
  FROM public.user_wallets
  WHERE user_id = v_user_id;

  RETURN jsonb_build_object('balance', v_balance);
END;
$$;

CREATE OR REPLACE FUNCTION public.get_user_coin_balance()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_balance INTEGER;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to access the wallet.';
  END IF;

  SELECT coin_balance INTO v_balance
  FROM public.user_wallets
  WHERE user_id = v_user_id;

  IF v_balance IS NULL THEN
    PERFORM public.ensure_user_wallet();
    SELECT coin_balance INTO v_balance
    FROM public.user_wallets
    WHERE user_id = v_user_id;
  END IF;

  RETURN COALESCE(v_balance, 0);
END;
$$;

CREATE OR REPLACE FUNCTION public.purchase_coin_pack(
  p_pack_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_pack_key TEXT;
  v_amount INTEGER;
  v_balance INTEGER;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to purchase coins.';
  END IF;

  v_pack_key := lower(trim(p_pack_key));

  IF v_pack_key = 'starter' THEN
    v_amount := 10;
  ELSIF v_pack_key = 'boost' THEN
    v_amount := 50;
  ELSIF v_pack_key = 'pro' THEN
    v_amount := 100;
  ELSE
    RAISE EXCEPTION 'Unsupported coin pack key.';
  END IF;

  INSERT INTO public.user_wallets (user_id, coin_balance)
  VALUES (v_user_id, 0)
  ON CONFLICT (user_id)
  DO NOTHING;

  UPDATE public.user_wallets
  SET coin_balance = coin_balance + v_amount,
      updated_at = now()
  WHERE user_id = v_user_id;

  INSERT INTO public.coin_transactions (user_id, kind, reason, amount, balance_after, metadata)
  SELECT
    v_user_id,
    'purchase',
    'coin_pack_' || v_pack_key,
    v_amount,
    coin_balance,
    jsonb_build_object('pack_key', v_pack_key)
  FROM public.user_wallets
  WHERE user_id = v_user_id;

  SELECT coin_balance INTO v_balance
  FROM public.user_wallets
  WHERE user_id = v_user_id;

  RETURN jsonb_build_object('balance', v_balance);
END;
$$;

CREATE OR REPLACE FUNCTION public.deduct_coins(
  p_amount INTEGER,
  p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_balance INTEGER;
  v_new_balance INTEGER;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to spend coins.';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'A positive coin amount is required.';
  END IF;

  SELECT coin_balance INTO v_balance
  FROM public.user_wallets
  WHERE user_id = v_user_id;

  IF v_balance IS NULL THEN
    PERFORM public.ensure_user_wallet();
    SELECT coin_balance INTO v_balance
    FROM public.user_wallets
    WHERE user_id = v_user_id;
  END IF;

  IF v_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient coins to complete this action.';
  END IF;

  v_new_balance := v_balance - p_amount;

  UPDATE public.user_wallets
  SET coin_balance = v_new_balance,
      updated_at = now()
  WHERE user_id = v_user_id;

  INSERT INTO public.coin_transactions (user_id, kind, reason, amount, balance_after, metadata)
  VALUES (
    v_user_id,
    'spent',
    p_reason,
    -p_amount,
    v_new_balance,
    jsonb_build_object('reason', p_reason)
  );

  RETURN jsonb_build_object('balance', v_new_balance);
END;
$$;
