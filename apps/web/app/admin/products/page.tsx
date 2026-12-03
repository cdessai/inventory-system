import Link from 'next/link';
import { ProductDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { formatMoney } from '@/lib/money';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: { search?: string; page?: string };
}) {
  const search = searchParams.search ?? '';
  const page = searchParams.page ?? '1';

  const params = new URLSearchParams();
  if (search) params.set('search', search);
  params.set('page', page);
  params.set('pageSize', '20');

  const result = await serverApiFetch<PaginatedResult<ProductDto>>(`/products?${params.toString()}`);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Products</h1>
          <p className="text-sm text-slate-500">{result.total} total products</p>
        </div>
        <Link href="/admin/products/new">
          <Button variant="primary">New Product</Button>
        </Link>
      </div>

      <form action="/admin/products" method="GET" className="flex gap-2">
        <Input name="search" placeholder="Search by name or SKU" defaultValue={search} className="max-w-sm" />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      <Table>
        <Thead>
          <Th>Name</Th>
          <Th>SKU</Th>
          <Th>HSN</Th>
          <Th>Category</Th>
          <Th>Selling price</Th>
          <Th>On hand</Th>
          <Th>Status</Th>
        </Thead>
        <tbody>
          {result.data.map((product) => (
            <Tr key={product.id}>
              <Td>
                <Link href={`/admin/products/${product.id}/edit`} className="text-emerald-700 hover:underline">
                  {product.name}
                </Link>
              </Td>
              <Td>{product.sku}</Td>
              <Td>{product.hsnCode ?? '—'}</Td>
              <Td>{product.category?.name ?? '—'}</Td>
              <Td>{formatMoney(product.sellingPrice)}</Td>
              <Td>
                {(() => {
                  const qty = product.inventory?.quantityOnHand;
                  if (qty == null) return '—';
                  const value = parseFloat(qty);
                  return (
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${value <= 10 ? 'bg-red-50 text-red-700' : value <= 30 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                      {qty}
                    </span>
                  );
                })()}
              </Td>
              <Td>
                <span className={product.isActive ? 'text-emerald-700' : 'text-slate-400'}>
                  {product.isActive ? 'Active' : 'Inactive'}
                </span>
              </Td>
            </Tr>
          ))}
          {result.data.length === 0 && (
            <Tr>
              <Td className="text-slate-500">No products found.</Td>
              <Td>{null}</Td>
              <Td>{null}</Td>
              <Td>{null}</Td>
              <Td>{null}</Td>
              <Td>{null}</Td>
              <Td>{null}</Td>
            </Tr>
          )}
        </tbody>
      </Table>

      {result.totalPages > 1 && (
        <div className="flex items-center gap-3 text-sm text-slate-600">
          {Array.from({ length: result.totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/admin/products?${new URLSearchParams({ ...(search ? { search } : {}), page: String(p) }).toString()}`}
              className={p === result.page ? 'font-semibold text-emerald-700' : 'hover:underline'}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
