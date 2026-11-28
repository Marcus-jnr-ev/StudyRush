import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { COIN_PACKAGES } from '@/lib/coins/config';

function buildDemoReference(packKey: string) {
  return `demo_${packKey}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { packKey } = await request.json();
    const selectedPack = COIN_PACKAGES.find((pack) => pack.key === packKey);

    if (!selectedPack) {
      return NextResponse.json({ error: 'Unsupported coin pack selected.' }, { status: 400 });
    }

    const { error: walletError } = await supabase.rpc('ensure_user_wallet');
    if (walletError) {
      return NextResponse.json({ error: walletError.message || 'Unable to create wallet.' }, { status: 500 });
    }

    const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY;
    const paystackPublicKey = process.env.PAYSTACK_PUBLIC_KEY;

    if (!paystackSecretKey || !paystackPublicKey) {
      return NextResponse.json({
        mode: 'demo',
        reference: buildDemoReference(selectedPack.key),
        packKey: selectedPack.key,
        coins: selectedPack.coins,
        amountNaira: selectedPack.priceNaira,
        message: 'Demo checkout ready. Confirming purchase via verification endpoint.',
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
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to initiate coin purchase.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
