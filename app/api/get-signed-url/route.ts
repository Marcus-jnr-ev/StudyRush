import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getSignedUploadUrlAction } from '@/lib/game/actions';

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { tournamentId, fileName, fileSize } = await request.json();
    if (
      typeof tournamentId !== 'string' ||
      typeof fileName !== 'string' ||
      !Number.isSafeInteger(fileSize) ||
      fileSize < 1 ||
      fileSize > 15 * 1024 * 1024
    ) {
      return NextResponse.json({ error: 'A tournament ID, file name, and valid PDF size are required.' }, { status: 400 });
    }

    const result = await getSignedUploadUrlAction(tournamentId, fileName, fileSize);
    return NextResponse.json({ signedUrl: result.signedUrl, path: result.path });
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to get signed URL';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
