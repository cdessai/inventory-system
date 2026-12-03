import { CategoryDto, SupplierDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { createCategory, createProduct } from '@/lib/actions/products.actions';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { ProductFormFields } from '../product-form-fields';

export default async function NewProductPage() {
  const [categories, suppliers] = await Promise.all([
    serverApiFetch<CategoryDto[]>('/products/categories'),
    serverApiFetch<SupplierDto[]>('/suppliers'),
  ]);

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-xl font-semibold text-slate-900">New Product</h1>

      <Card>
        <form action={createProduct} className="space-y-6">
          <ProductFormFields categories={categories} suppliers={suppliers} />
          <Button type="submit">Create Product</Button>
        </form>
      </Card>

      <Card>
        <Label htmlFor="new-category-name">Quick add category</Label>
        <form action={createCategory} className="flex gap-2">
          <Input id="new-category-name" name="name" placeholder="Category name" />
          <Button type="submit" variant="secondary">
            Add
          </Button>
        </form>
      </Card>
    </div>
  );
}
