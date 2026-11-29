import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { COIN_PACKAGES } from '@/lib/coins/config';
import { ensureWalletAction } from '@/lib/coins/actions';
import { isCoinPurchaseCreditReady } from '@/lib/coins/admin-actions';

type PaystackInitializeResponse = {
  status?: boolean;
  message?: string;
  data?: {
    authorization_url?: string;
    reference?: string;
  };
};

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    if (!user.email) {
      return NextResponse.json({ error: 'Your account needs an email address to purchase coins.' }, { status: 400 });
    }

    const body: unknown = await request.json();
    const packKey = typeof body === 'object' && body !== null && 'packKey' in body
      ? body.packKey
      : undefined;
    const selectedPack = COIN_PACKAGES.find((pack) => pack.key === packKey);
    if (!selectedPack) {
      return NextResponse.json({ error: 'Unsupported coin pack selected.' }, { status: 400 });
    }

    const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY;
    if (!paystackSecretKey) {
      return NextResponse.json({ error: 'Paystack is not configured. Coin purchases are unavailable.' }, { status: 503 });
    }
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ error: 'Secure coin purchase crediting is not configured.' }, { status: 503 });
    }
    if (!(await isCoinPurchaseCreditReady())) {
      return NextResponse.json({ error: 'Secure coin purchase crediting is not ready. Please try again later.' }, { status: 503 });
    }

    await ensureWalletAction();

    const origin = new URL(request.url).origin;
    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${paystackSecretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: user.email,
        amount: selectedPack.priceNaira * 100,
        currency: 'NGN',
        callback_url: `${origin}/wallet`,
        metadata: {
          user_id: user.id,
          pack_key: selectedPack.key,
        },
      }),
      cache: 'no-store',
    });

    const payload = await response.json() as PaystackInitializeResponse;
    const authorizationUrl = payload.data?.authorization_url;
    const reference = payload.data?.reference;
    if (!response.ok || !payload.status || !authorizationUrl || !reference) {
      console.error('Paystack transaction initialization failed:', payload.message ?? response.status);
      return NextResponse.json({ error: 'Unable to start Paystack checkout. Please try again.' }, { status: 502 });
    }

    return NextResponse.json({
      authorizationUrl,
      reference,
      packKey: selectedPack.key,
      coins: selectedPack.coins,
      amountNaira: selectedPack.priceNaira,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to initiate coin purchase.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
