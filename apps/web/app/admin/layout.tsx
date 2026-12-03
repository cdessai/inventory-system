import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { canAccess } from '@/lib/rbac';
import { NavShell } from '@/components/nav-shell';

const LINKS = [
  { href: '/admin', label: 'Dashboard' },
  { href: '/admin/products', label: 'Products' },
  { href: '/admin/suppliers', label: 'Suppliers' },
  { href: '/admin/purchases', label: 'Purchases' },
  { href: '/admin/inventory', label: 'Inventory' },
  { href: '/admin/inventory/expiring', label: 'Expiring Soon' },
  { href: '/admin/users', label: 'Users' },
  { href: '/reports/sales-summary', label: 'Reports' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  if (!canAccess('admin', user.role)) {
    redirect('/pos');
  }

  return (
    <NavShell user={user} title="Admin" links={LINKS}>
      {children}
    </NavShell>
  );
}
