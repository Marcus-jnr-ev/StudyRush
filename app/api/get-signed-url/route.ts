import { NextResponse } from 'next/server';
import { getSignedUploadUrlAction } from '@/lib/game/actions';

export async function POST(request: Request) {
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
  try {
    const result = await getSignedUploadUrlAction(tournamentId, fileName, fileSize);
    return NextResponse.json({ signedUrl: result.signedUrl, path: result.path });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to get signed URL' }, { status: 500 });
  }
}
