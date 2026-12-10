import { NextResponse } from 'next/server';
import { checkVerification } from '@/lib/whatsapp';
import { signInOrCreate } from '@/lib/auth';

// GET /api/auth/whatsapp/status?id=ver_...
// Always ask the API from the server. Never accept "it is verified" from the browser.
export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('id');
  if (!id) return NextResponse.json({ status: 'unknown_attempt' }, { status: 400 });
  try {
    const v = await checkVerification(id); // waits up to 20 seconds while pending
    if (v.status === 'expired') return NextResponse.json({ status: 'expired' });
    if (!v.verified || !v.phone_number) return NextResponse.json({ status: 'pending' });

    // v.phone_number is the number WhatsApp saw the message come from, in international format.
    await signInOrCreate(v.phone_number); // your code: find or create the user, then set your session cookie
    return NextResponse.json({ status: 'verified', phone: v.phone_number });
  } catch (err) {
    return NextResponse.json({ status: 'error', error: err instanceof Error ? err.message : 'verification_unavailable' }, { status: 502 });
  }
}
