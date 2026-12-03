import { CategoryDto, GST_SLABS, GST_SLAB_LABELS, ProductDto, SupplierDto, UnitOfMeasure } from '@inventory/shared-types';
import { Input, Label, Select } from '@/components/ui/input';

const UNIT_OPTIONS = Object.values(UnitOfMeasure);

export function ProductFormFields({
  categories,
  suppliers,
  product,
}: {
  categories: CategoryDto[];
  suppliers: SupplierDto[];
  product?: ProductDto;
}) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" required defaultValue={product?.name} />
      </div>
      <div>
        <Label htmlFor="sku">SKU</Label>
        <Input id="sku" name="sku" required defaultValue={product?.sku} />
      </div>
      <div>
        <Label htmlFor="barcode">Barcode</Label>
        <Input id="barcode" name="barcode" defaultValue={product?.barcode ?? ''} />
      </div>
      <div>
        <Label htmlFor="hsnCode">HSN Code</Label>
        <Input
          id="hsnCode"
          name="hsnCode"
          required={!product}
          defaultValue={product?.hsnCode ?? ''}
          placeholder="e.g. 0803"
        />
      </div>
      <div>
        <Label htmlFor="categoryId">Category</Label>
        <Select id="categoryId" name="categoryId" defaultValue={product?.categoryId ?? ''}>
          <option value="">No category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="unitOfMeasure">Unit of measure</Label>
        <Select id="unitOfMeasure" name="unitOfMeasure" defaultValue={product?.unitOfMeasure ?? UnitOfMeasure.EACH}>
          {UNIT_OPTIONS.map((unit) => (
            <option key={unit} value={unit}>
              {unit}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="defaultSupplierId">Default supplier</Label>
        <Select id="defaultSupplierId" name="defaultSupplierId" defaultValue={product?.defaultSupplierId ?? ''}>
          <option value="">No default supplier</option>
          {suppliers.map((supplier) => (
            <option key={supplier.id} value={supplier.id}>
              {supplier.name}
            </option>
          ))}
        </Select>
      </div>
      <div>
        <Label htmlFor="costPrice">Cost price (₹)</Label>
        <Input
          id="costPrice"
          name="costPrice"
          type="number"
          step="0.01"
          min="0"
          required
          defaultValue={product?.costPrice}
        />
      </div>
      <div>
        <Label htmlFor="sellingPrice">Selling price (₹)</Label>
        <Input
          id="sellingPrice"
          name="sellingPrice"
          type="number"
          step="0.01"
          min="0"
          required
          defaultValue={product?.sellingPrice}
        />
      </div>
      <div>
        <Label htmlFor="taxRate">GST Rate</Label>
        <Select
          id="taxRate"
          name="taxRate"
          defaultValue={product?.taxRate ?? '0'}
        >
          {GST_SLABS.map((slab) => (
            <option key={slab} value={slab}>
              {GST_SLAB_LABELS[slab]}
            </option>
          ))}
        </Select>
      </div>
      {!product && (
        <div>
          <Label htmlFor="initialQuantityOnHand">Initial quantity on hand</Label>
          <Input id="initialQuantityOnHand" name="initialQuantityOnHand" type="number" min="0" defaultValue={0} />
        </div>
      )}
      <div>
        <Label htmlFor="reorderThreshold">Reorder threshold</Label>
        <Input
          id="reorderThreshold"
          name="reorderThreshold"
          type="number"
          min="0"
          defaultValue={product?.inventory?.reorderThreshold}
        />
      </div>
      <div>
        <Label htmlFor="reorderQuantity">Reorder quantity</Label>
        <Input
          id="reorderQuantity"
          name="reorderQuantity"
          type="number"
          min="0"
          defaultValue={product?.inventory?.reorderQuantity}
        />
      </div>
      <div className="sm:col-span-2">
        <Label htmlFor="description">Description</Label>
        <Input id="description" name="description" defaultValue={product?.description ?? ''} />
      </div>
    </div>
  );
}
