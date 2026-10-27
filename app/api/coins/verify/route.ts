import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { COIN_PACKAGES } from '@/lib/coins/config';

export async function POST(request: Request) {
  try {
    const { reference, packKey } = await request.json();

    if (!reference || !packKey) {
      return NextResponse.json({ error: 'reference and packKey are required.' }, { status: 400 });
    }

    const selectedPack = COIN_PACKAGES.find((pack) => pack.key === packKey);
    if (!selectedPack) {
      return NextResponse.json({ error: 'Unsupported coin pack selected.' }, { status: 400 });
    }

    const supabase = await createClient();
    const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY;

    if (!paystackSecretKey) {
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

    // Paystack live verification path: keep this server-authoritative and do not trust localStorage.
    const verificationUrl = `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`;
    const response = await fetch(verificationUrl, {
      headers: {
        Authorization: `Bearer ${paystackSecretKey}`,
      },
    });

    const payload = await response.json();
    if (!response.ok || !payload?.data?.status || payload.data.status !== 'success') {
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
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Unable to verify purchase.' }, { status: 500 });
  }
}
