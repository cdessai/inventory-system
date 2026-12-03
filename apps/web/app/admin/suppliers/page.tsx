import Link from 'next/link';
import { SupplierDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';
import { Table, Thead, Th, Tr, Td } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default async function SuppliersPage({ searchParams }: { searchParams: { search?: string } }) {
  const search = searchParams.search ?? '';
  const params = new URLSearchParams();
  if (search) params.set('search', search);

  const suppliers = await serverApiFetch<SupplierDto[]>(`/suppliers?${params.toString()}`);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Suppliers</h1>
          <p className="text-sm text-slate-500">{suppliers.length} suppliers</p>
        </div>
        <Link href="/admin/suppliers/new">
          <Button variant="primary">New Supplier</Button>
        </Link>
      </div>

      <form action="/admin/suppliers" method="GET" className="flex gap-2">
        <Input name="search" placeholder="Search by name" defaultValue={search} className="max-w-sm" />
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      <Table>
        <Thead>
          <Th>Name</Th>
          <Th>Contact person</Th>
          <Th>Email</Th>
          <Th>Phone</Th>
          <Th>Status</Th>
        </Thead>
        <tbody>
          {suppliers.map((supplier) => (
            <Tr key={supplier.id}>
              <Td>
                <Link href={`/admin/suppliers/${supplier.id}/edit`} className="text-emerald-700 hover:underline">
                  {supplier.name}
                </Link>
              </Td>
              <Td>{supplier.contactPerson ?? '—'}</Td>
              <Td>{supplier.email ?? '—'}</Td>
              <Td>{supplier.phone ?? '—'}</Td>
              <Td>
                <span className={supplier.isActive ? 'text-emerald-700' : 'text-slate-400'}>
                  {supplier.isActive ? 'Active' : 'Inactive'}
                </span>
              </Td>
            </Tr>
          ))}
          {suppliers.length === 0 && (
            <Tr>
              <Td className="text-slate-500">No suppliers found.</Td>
              <Td>{null}</Td>
              <Td>{null}</Td>
              <Td>{null}</Td>
              <Td>{null}</Td>
            </Tr>
          )}
        </tbody>
      </Table>
    </div>
  );
}
