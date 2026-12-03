import { SupplierDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { deleteSupplier, updateSupplier } from '@/lib/actions/suppliers.actions';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SupplierFormFields } from '../../supplier-form-fields';

export default async function EditSupplierPage({ params }: { params: { id: string } }) {
  const supplier = await serverApiFetch<SupplierDto>(`/suppliers/${params.id}`);

  const updateSupplierWithId = updateSupplier.bind(null, supplier.id);
  const deleteSupplierWithId = deleteSupplier.bind(null, supplier.id);

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-xl font-semibold text-slate-900">Edit Supplier</h1>

      <Card>
        <form action={updateSupplierWithId} className="space-y-6">
          <SupplierFormFields supplier={supplier} />
          <Button type="submit">Save Changes</Button>
        </form>
      </Card>

      {supplier.isActive && (
        <Card>
          <h2 className="mb-2 text-sm font-semibold text-slate-900">Danger zone</h2>
          <p className="mb-3 text-sm text-slate-500">
            Deactivating a supplier keeps its purchase history but hides it from new selections.
          </p>
          <form action={deleteSupplierWithId}>
            <Button type="submit" variant="danger">
              Deactivate Supplier
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
