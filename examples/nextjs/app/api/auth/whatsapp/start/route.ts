import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { startVerification } from '@/lib/whatsapp';

// POST /api/auth/whatsapp/start   body: { phone?: string }
// Returns the link to put behind your "Continue with WhatsApp" button, plus the code for desktop users.
export async function POST(req: Request) {
  const { phone } = (await req.json().catch(() => ({}))) as { phone?: string };
  try {
    const v = await startVerification(randomUUID(), phone);
    // Hand the verification id to the browser only inside a signed or httpOnly value in a real app
    // (a cookie, or your own attempts table). It is returned here to keep the sample short.
    return NextResponse.json({ id: v.id, link: v.link, code: v.code, send_to: v.send_to });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'verification_unavailable' }, { status: 502 });
  }
}
