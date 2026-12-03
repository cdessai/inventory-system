import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { Role } from '@inventory/shared-types';

export default async function RootPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  redirect(user.role === Role.CASHIER ? '/pos' : '/admin');
}
