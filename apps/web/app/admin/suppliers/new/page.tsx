import { createSupplier } from '@/lib/actions/suppliers.actions';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SupplierFormFields } from '../supplier-form-fields';

export default function NewSupplierPage() {
  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-xl font-semibold text-slate-900">New Supplier</h1>
      <Card>
        <form action={createSupplier} className="space-y-6">
          <SupplierFormFields />
          <Button type="submit">Create Supplier</Button>
        </form>
      </Card>
    </div>
  );
}
