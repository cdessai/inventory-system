import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { canAccess } from '@/lib/rbac';
import { NavShell } from '@/components/nav-shell';

const LINKS = [
  { href: '/pos', label: 'Checkout' },
  { href: '/pos/history', label: 'My Sales' },
];

export default async function PosLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  if (!canAccess('pos', user.role)) {
    redirect('/admin');
  }

  return (
    <NavShell user={user} title="POS" links={LINKS}>
      {children}
    </NavShell>
  );
}
