import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { COIN_PACKAGES } from '@/lib/coins/config';
import { creditVerifiedCoinPack, isCoinPurchaseCreditReady } from '@/lib/coins/admin-actions';

type PaystackVerificationResponse = {
  status?: boolean;
  message?: string;
  data?: {
    amount?: number;
    currency?: string;
    reference?: string;
    status?: string;
    metadata?: {
      pack_key?: string;
      user_id?: string;
    };
  };
};

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const body: unknown = await request.json();
    const reference = typeof body === 'object' && body !== null && 'reference' in body
      ? body.reference
      : undefined;
    if (typeof reference !== 'string' || !reference.trim()) {
      return NextResponse.json({ error: 'A valid payment reference is required.' }, { status: 400 });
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

    const response = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${paystackSecretKey}` },
        cache: 'no-store',
      }
    );
    const payload = await response.json() as PaystackVerificationResponse;
    const transaction = payload.data;

    if (!response.ok || !payload.status || !transaction) {
      return NextResponse.json({ error: 'Unable to verify this Paystack payment.' }, { status: 502 });
    }

    const selectedPack = COIN_PACKAGES.find((pack) => pack.key === transaction.metadata?.pack_key);
    if (
      transaction.status !== 'success' ||
      transaction.reference !== reference ||
      transaction.metadata?.user_id !== user.id ||
      !selectedPack ||
      Number(transaction.amount) !== selectedPack.priceNaira * 100 ||
      transaction.currency !== 'NGN'
    ) {
      return NextResponse.json({ error: 'Payment verification failed. No coins were added.' }, { status: 400 });
    }

    const result = await creditVerifiedCoinPack(
      user.id,
      selectedPack.key,
      reference,
      Number(transaction.amount)
    );

    return NextResponse.json({
      success: true,
      reference,
      balance: result.balance,
      alreadyProcessed: result.alreadyProcessed,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to verify purchase.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
