import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { data, error } = await supabase.rpc('get_user_coin_balance');

    if (error) {
      return NextResponse.json({ error: error.message || 'Unable to load wallet balance.' }, { status: 500 });
    }

    return NextResponse.json({ balance: Number(data ?? 0) });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unable to load wallet balance.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
