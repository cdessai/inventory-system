'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

const COOKIE_MAX_AGE: Record<string, number> = {
  access_token: 15 * 60,
  refresh_token: 7 * 24 * 60 * 60,
};

function relaySetCookies(setCookieHeaders: string[]) {
  const cookieStore = cookies();
  for (const header of setCookieHeaders) {
    const [pair] = header.split(';');
    const eqIdx = pair.indexOf('=');
    if (eqIdx === -1) continue;
    const name = pair.slice(0, eqIdx).trim();
    const value = pair.slice(eqIdx + 1).trim();
    if (!(name in COOKIE_MAX_AGE)) continue;
    cookieStore.set(name, value, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: COOKIE_MAX_AGE[name],
    });
  }
}

export interface LoginActionState {
  error?: string;
}

export async function loginAction(
  _prevState: LoginActionState | undefined,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get('email') ?? '');
  const password = String(formData.get('password') ?? '');

  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: 'Login failed' }));
    return { error: body.message ?? 'Invalid email or password' };
  }

  const setCookies = res.headers.getSetCookie?.() ?? [];
  relaySetCookies(setCookies);

  const data = await res.json();
  const role = data.user?.role;

  redirect(role === 'CASHIER' ? '/pos' : '/admin');
}

export async function logoutAction() {
  const cookieStore = cookies();
  await fetch(`${API_URL}/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookieStore.toString() },
    cache: 'no-store',
  }).catch(() => undefined);
  cookieStore.delete('access_token');
  cookieStore.delete('refresh_token');
  redirect('/login');
}
