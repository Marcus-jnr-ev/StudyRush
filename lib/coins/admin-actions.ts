import { createAdminClient } from '@/lib/supabase/admin';
import type { CoinPackKey } from '@/lib/coins/config';

export async function isCoinPurchaseCreditReady() {
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc('coin_purchase_credit_ready');

  if (error) {
    console.error('Failed to check coin purchase credit configuration:', error);
    return false;
  }

  return data === true;
}

export async function creditVerifiedCoinPack(
  userId: string,
  packKey: CoinPackKey,
  reference: string,
  amountKobo: number
) {
  const supabase = createAdminClient();
  const { data, error } = await supabase.rpc('credit_verified_coin_pack', {
    p_user_id: userId,
    p_pack_key: packKey,
    p_reference: reference,
    p_amount_kobo: amountKobo,
  });

  if (error) {
    console.error('Failed to credit verified coin purchase:', error);
    throw new Error(error.message || 'Unable to complete verified purchase.');
  }

  return {
    balance: Number(data?.balance ?? 0),
    alreadyProcessed: Boolean(data?.already_processed),
  };
}
