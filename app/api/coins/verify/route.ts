import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { COIN_PACKAGES } from '@/lib/coins/config';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { reference, packKey } = await request.json();

    if (typeof reference !== 'string' || !reference.trim() || typeof packKey !== 'string') {
      return NextResponse.json({ error: 'reference and packKey are required.' }, { status: 400 });
    }

    const selectedPack = COIN_PACKAGES.find((pack) => pack.key === packKey);
    if (!selectedPack) {
      return NextResponse.json({ error: 'Unsupported coin pack selected.' }, { status: 400 });
    }

    // Idempotency guard: prevent double-crediting the same payment reference
    const { data: existingTx } = await supabase
      .from('coin_transactions')
      .select('id, balance_after')
      .eq('user_id', user.id)
      .contains('metadata', { reference })
      .limit(1)
      .maybeSingle();

    if (existingTx) {
      return NextResponse.json({
        success: true,
        reference,
        balance: Number(existingTx.balance_after ?? 0),
        alreadyProcessed: true,
      });
    }

    const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY;

    if (!paystackSecretKey) {
      if (!reference.startsWith(`demo_${selectedPack.key}_`)) {
        return NextResponse.json({ error: 'Invalid demo checkout reference.' }, { status: 400 });
      }

      const { data, error } = await supabase.rpc('purchase_coin_pack', { p_pack_key: selectedPack.key });

      if (error) {
        return NextResponse.json({ error: error.message || 'Unable to verify demo checkout.' }, { status: 500 });
      }

      return NextResponse.json({
        success: true,
        reference,
        balance: Number((data as { balance?: number } | null)?.balance ?? 0),
        mode: 'demo',
      });
    }

    // Paystack live verification path: server-authoritative amount & status check
    const verificationUrl = `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`;
    const response = await fetch(verificationUrl, {
      headers: {
        Authorization: `Bearer ${paystackSecretKey}`,
      },
    });

    const payload = await response.json();
    const expectedAmountKobo = selectedPack.priceNaira * 100;
    if (
      !response.ok ||
      payload?.data?.status !== 'success' ||
      Number(payload?.data?.amount) !== expectedAmountKobo ||
      (payload?.data?.currency && payload.data.currency !== 'NGN')
    ) {
      return NextResponse.json({ error: 'Payment verification failed.' }, { status: 400 });
    }

    const { data, error } = await supabase.rpc('purchase_coin_pack', { p_pack_key: selectedPack.key });
    if (error) {
      return NextResponse.json({ error: error.message || 'Unable to credit wallet.' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      reference,
      balance: Number((data as { balance?: number } | null)?.balance ?? 0),
      mode: 'paystack',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to verify purchase.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
