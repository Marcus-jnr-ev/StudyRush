'use server';

import { createClient } from '@/lib/supabase/server';

export async function getWalletBalanceAction() {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('get_user_coin_balance');
  if (error) {
    console.error('Failed to fetch wallet balance:', error);
    throw new Error(error.message || 'Unable to fetch wallet balance.');
  }

  return Number(data ?? 0);
}

export async function ensureWalletAction() {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('ensure_user_wallet');
  if (error) {
    console.error('Failed to ensure wallet:', error);
    throw new Error(error.message || 'Unable to create wallet.');
  }

  return {
    balance: Number((data as { balance?: number } | null)?.balance ?? 0),
  };
}

export async function debitCoinsAction(amount: number, reason: 'create-tournament' | 'join-tournament') {
  const supabase = await createClient();

  const { data, error } = await supabase.rpc('deduct_coins', {
    p_amount: amount,
    p_reason: reason,
  });

  if (error) {
    console.error('Failed to debit coins:', error);
    throw new Error(error.message || 'Insufficient coins for this action.');
  }

  return {
    balance: Number((data as { balance?: number } | null)?.balance ?? 0),
  };
}

