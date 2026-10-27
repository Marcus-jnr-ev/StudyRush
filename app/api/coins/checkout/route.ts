import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { COIN_PACKAGES } from '@/lib/coins/config';

function buildDemoReference(packKey: string) {
  return `demo_${packKey}_${Date.now()}`;
}

export async function POST(request: Request) {
  try {
    const { packKey } = await request.json();
    const selectedPack = COIN_PACKAGES.find((pack) => pack.key === packKey);

    if (!selectedPack) {
      return NextResponse.json({ error: 'Unsupported coin pack selected.' }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: walletData, error: walletError } = await supabase.rpc('ensure_user_wallet');

    if (walletError) {
      return NextResponse.json({ error: walletError.message || 'Unable to create wallet.' }, { status: 500 });
    }

    const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY;
    const paystackPublicKey = process.env.PAYSTACK_PUBLIC_KEY;

    if (!paystackSecretKey || !paystackPublicKey) {
      await supabase.rpc('purchase_coin_pack', { p_pack_key: selectedPack.key });

      return NextResponse.json({
        mode: 'demo',
        reference: buildDemoReference(selectedPack.key),
        packKey: selectedPack.key,
        coins: selectedPack.coins,
        amountNaira: selectedPack.priceNaira,
        message: 'Demo checkout succeeded. Real Paystack credentials are not configured in this environment.',
      });
    }

    return NextResponse.json({
      mode: 'paystack',
      reference: buildDemoReference(selectedPack.key),
      packKey: selectedPack.key,
      coins: selectedPack.coins,
      amountNaira: selectedPack.priceNaira,
      publicKey: paystackPublicKey,
      message: 'Paystack checkout ready.',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Unable to initiate coin purchase.' }, { status: 500 });
  }
}
