'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { CreateSupplierDto, UpdateSupplierDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';

function optionalString(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed ? trimmed : undefined;
}

function buildSupplierPayload(formData: FormData): CreateSupplierDto {
  return {
    name: String(formData.get('name') ?? '').trim(),
    contactPerson: optionalString(formData, 'contactPerson'),
    email: optionalString(formData, 'email'),
    phone: optionalString(formData, 'phone'),
    address: optionalString(formData, 'address'),
  };
}

export async function createSupplier(formData: FormData): Promise<void> {
  const payload = buildSupplierPayload(formData);
  await serverApiFetch('/suppliers', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  revalidatePath('/admin/suppliers');
  redirect('/admin/suppliers');
}

export async function updateSupplier(id: string, formData: FormData): Promise<void> {
  const payload: UpdateSupplierDto = buildSupplierPayload(formData);
  await serverApiFetch(`/suppliers/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  revalidatePath('/admin/suppliers');
  revalidatePath(`/admin/suppliers/${id}/edit`);
  redirect('/admin/suppliers');
}

export async function deleteSupplier(id: string): Promise<void> {
  await serverApiFetch(`/suppliers/${id}`, { method: 'DELETE' });
  revalidatePath('/admin/suppliers');
  redirect('/admin/suppliers');
}
