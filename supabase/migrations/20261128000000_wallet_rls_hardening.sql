-- Migration: 20261128000000_wallet_rls_hardening.sql
-- Description: Remove direct client UPDATE/INSERT RLS policies on user_wallets and coin_transactions.
-- All wallet mutations must go through SECURITY DEFINER RPCs (ensure_user_wallet, purchase_coin_pack, deduct_coins).

DROP POLICY IF EXISTS "Users can update their own wallet" ON public.user_wallets;
DROP POLICY IF EXISTS "Users can insert their own wallet" ON public.user_wallets;
DROP POLICY IF EXISTS "System can insert coin transactions" ON public.coin_transactions;
