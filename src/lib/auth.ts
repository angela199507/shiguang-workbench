import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const UID_COOKIE = 'sg_uid';

export async function currentUserId(): Promise<number | null> {
  const jar = await cookies();
  const raw = jar.get(UID_COOKIE)?.value;
  const id = Number(raw);
  return raw && Number.isFinite(id) && id > 0 ? id : null;
}

export async function setUidCookie(res: NextResponse, id: number): Promise<NextResponse> {
  res.cookies.set(UID_COOKIE, String(id), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}

export async function clearUidCookie(res: NextResponse): Promise<NextResponse> {
  res.cookies.set(UID_COOKIE, '', { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 0 });
  return res;
}

export function ok(data: unknown, status = 200) {
  return NextResponse.json({ ok: true, data }, { status });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status });
}
