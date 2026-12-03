import { getCurrentUser } from '@/lib/auth';
import { Checkout } from '@/components/pos/checkout';

export default async function PosPage() {
  const user = await getCurrentUser();

  return <Checkout cashierId={user?.id} />;
}
