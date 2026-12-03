import { SupplierDto } from '@inventory/shared-types';
import { Input, Label } from '@/components/ui/input';

export function SupplierFormFields({ supplier }: { supplier?: SupplierDto }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" required defaultValue={supplier?.name} />
      </div>
      <div>
        <Label htmlFor="contactPerson">Contact person</Label>
        <Input id="contactPerson" name="contactPerson" defaultValue={supplier?.contactPerson ?? ''} />
      </div>
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" defaultValue={supplier?.email ?? ''} />
      </div>
      <div>
        <Label htmlFor="phone">Phone</Label>
        <Input id="phone" name="phone" defaultValue={supplier?.phone ?? ''} />
      </div>
      <div className="sm:col-span-2">
        <Label htmlFor="address">Address</Label>
        <Input id="address" name="address" defaultValue={supplier?.address ?? ''} />
      </div>
    </div>
  );
}
