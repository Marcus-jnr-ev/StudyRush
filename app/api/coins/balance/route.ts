import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getWalletBalanceAction } from '@/lib/coins/actions';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const balance = await getWalletBalanceAction();
    return NextResponse.json({ balance });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to load wallet balance.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
