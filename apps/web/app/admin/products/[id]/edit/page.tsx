import { CategoryDto, ProductDto, SupplierDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { deleteProduct, updateProduct } from '@/lib/actions/products.actions';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ProductFormFields } from '../../product-form-fields';

export default async function EditProductPage({ params }: { params: { id: string } }) {
  const [product, categories, suppliers] = await Promise.all([
    serverApiFetch<ProductDto>(`/products/${params.id}`),
    serverApiFetch<CategoryDto[]>('/products/categories'),
    serverApiFetch<SupplierDto[]>('/suppliers'),
  ]);

  const updateProductWithId = updateProduct.bind(null, product.id);
  const deleteProductWithId = deleteProduct.bind(null, product.id);

  return (
    <div className="max-w-2xl space-y-6">
      <h1 className="text-xl font-semibold text-slate-900">Edit Product</h1>

      <Card>
        <form action={updateProductWithId} className="space-y-6">
          <ProductFormFields categories={categories} suppliers={suppliers} product={product} />
          <Button type="submit">Save Changes</Button>
        </form>
      </Card>

      {product.isActive && (
        <Card>
          <h2 className="mb-2 text-sm font-semibold text-slate-900">Danger zone</h2>
          <p className="mb-3 text-sm text-slate-500">
            Deactivating a product hides it from new sales and purchase orders but keeps its history.
          </p>
          <form action={deleteProductWithId}>
            <Button type="submit" variant="danger">
              Deactivate Product
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
