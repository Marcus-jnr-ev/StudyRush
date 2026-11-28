import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { startQuestionGenerationAction } from '@/lib/game/actions';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { tournamentId } = await request.json();
    if (typeof tournamentId !== 'string' || !tournamentId.trim()) {
      return NextResponse.json({ error: 'tournamentId required' }, { status: 400 });
    }

    const result = await startQuestionGenerationAction(tournamentId);
    return NextResponse.json({ success: true, details: result });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Generation failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
