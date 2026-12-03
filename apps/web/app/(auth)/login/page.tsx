'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { loginAction, LoginActionState } from '@/lib/actions/auth.actions';

const initialState: LoginActionState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
    >
      {pending ? 'Signing in…' : 'Sign in'}
    </button>
  );
}

export default function LoginPage() {
  const [state, formAction] = useFormState(loginAction, initialState);

  return (
    <div className="overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-xl shadow-emerald-900/5">
      <div className="bg-emerald-700 px-8 py-7 text-white">
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-lg font-bold">CSM</div>
        <h1 className="text-2xl font-bold tracking-tight">Chaitanya’s Super Mart</h1>
        <p className="mt-1 text-sm text-emerald-100">Store operations portal</p>
      </div>

      <div className="p-8">
        <p className="mb-5 text-sm font-medium text-slate-600">Sign in to continue</p>
        <form action={formAction} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="username"
              placeholder="name@supermart.test"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          {state?.error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>}

          <SubmitButton />
        </form>
      </div>
    </div>
  );
}
