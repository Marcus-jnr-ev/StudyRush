import { NextResponse } from 'next/server';
import { startQuestionGenerationAction } from '@/lib/game/actions';

export async function POST(request: Request) {
  const { tournamentId } = await request.json();
  if (!tournamentId) {
    return NextResponse.json({ error: 'tournamentId required' }, { status: 400 });
  }
  try {
    const result = await startQuestionGenerationAction(tournamentId);
    return NextResponse.json({ success: true, details: result });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Generation failed' }, { status: 500 });
  }
}
