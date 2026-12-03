import { cookies } from 'next/headers';

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

/**
 * Server Component / Server Action fetch wrapper. Forwards the incoming
 * request's httpOnly cookies to the NestJS API so the API sees the same
 * session the browser has, without ever exposing the token to client JS.
 */
export async function serverApiFetch<T = unknown>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const cookieHeader = cookies().toString();

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookieHeader,
      ...options.headers,
    },
    cache: 'no-store',
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }

  if (res.status === 204) {
    return undefined as T;
  }

  return res.json();
}
