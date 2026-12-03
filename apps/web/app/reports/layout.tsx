import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { canAccess } from '@/lib/rbac';
import { NavShell } from '@/components/nav-shell';

const LINKS = [
  { href: '/reports/sales-summary', label: 'Sales Summary' },
  { href: '/reports/low-stock', label: 'Low Stock' },
  { href: '/reports/purchase-history', label: 'Purchase History' },
  { href: '/reports/top-products', label: 'Top Products' },
  { href: '/admin', label: 'Back to Admin' },
];

export default async function ReportsLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  if (!canAccess('reports', user.role)) {
    redirect('/pos');
  }

  return (
    <NavShell user={user} title="Reports" links={LINKS}>
      {children}
    </NavShell>
  );
}
