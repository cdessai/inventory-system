'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AuthUserDto } from '@inventory/shared-types';
import { logoutAction } from '@/lib/actions/auth.actions';

interface NavLink {
  href: string;
  label: string;
}

export function NavShell({
  user,
  title,
  links,
  children,
}: {
  user: AuthUserDto;
  title: string;
  links: NavLink[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex h-16 items-center justify-between gap-4">
            <Link
              href={
                title === 'POS'
                  ? '/pos'
                  : title === 'Reports'
                  ? '/reports/sales-summary'
                  : '/admin'
              }
              className="flex shrink-0 items-center gap-3"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-xs font-bold text-white shadow-sm">
                CSM
              </span>
              <span className="hidden sm:block">
                <span className="block text-sm font-bold leading-tight text-slate-900">
                  Chaitanya’s
                </span>
                <span className="block text-xs font-semibold tracking-wide text-emerald-700">
                  SUPER MART
                </span>
              </span>
            </Link>

            <nav className="hidden items-center gap-1 overflow-x-auto lg:flex">
              {links.map((link) => {
                const active =
                  pathname === link.href ||
                  pathname.startsWith(`${link.href}/`);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition ${
                      active
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-emerald-700'
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <div className="flex shrink-0 items-center gap-3">
              <span className="hidden text-right text-xs text-slate-500 xl:block">
                <span className="block font-medium text-slate-700">
                  {user.firstName} {user.lastName}
                </span>
                {user.role}
              </span>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                >
                  Log out
                </button>
              </form>
            </div>
          </div>

          <nav className="flex gap-1 overflow-x-auto pb-2 lg:hidden">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium ${
                  pathname === link.href
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-600'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}
