'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { CreateProductDto, UnitOfMeasure, UpdateProductDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';

function optionalString(formData: FormData, key: string): string | undefined {
  const value = formData.get(key);
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed ? trimmed : undefined;
}

function optionalNumber(formData: FormData, key: string): number | undefined {
  const value = optionalString(formData, key);
  return value === undefined ? undefined : Number(value);
}

function buildProductPayload(formData: FormData): CreateProductDto {
  return {
    sku: String(formData.get('sku') ?? '').trim(),
    name: String(formData.get('name') ?? '').trim(),
    barcode: optionalString(formData, 'barcode'),
    hsnCode: optionalString(formData, 'hsnCode'),
    description: optionalString(formData, 'description'),
    categoryId: optionalString(formData, 'categoryId'),
    unitOfMeasure: (formData.get('unitOfMeasure') as UnitOfMeasure) || UnitOfMeasure.EACH,
    costPrice: optionalNumber(formData, 'costPrice') ?? 0,
    sellingPrice: optionalNumber(formData, 'sellingPrice') ?? 0,
    taxRate: optionalNumber(formData, 'taxRate'),
    defaultSupplierId: optionalString(formData, 'defaultSupplierId'),
    initialQuantityOnHand: optionalNumber(formData, 'initialQuantityOnHand'),
    reorderThreshold: optionalNumber(formData, 'reorderThreshold'),
    reorderQuantity: optionalNumber(formData, 'reorderQuantity'),
  };
}

export async function createProduct(formData: FormData): Promise<void> {
  const payload = buildProductPayload(formData);
  await serverApiFetch('/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  revalidatePath('/admin/products');
  redirect('/admin/products');
}

export async function updateProduct(id: string, formData: FormData): Promise<void> {
  const payload: UpdateProductDto = buildProductPayload(formData);
  await serverApiFetch(`/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  revalidatePath('/admin/products');
  revalidatePath(`/admin/products/${id}/edit`);
  redirect('/admin/products');
}

export async function deleteProduct(id: string): Promise<void> {
  await serverApiFetch(`/products/${id}`, { method: 'DELETE' });
  revalidatePath('/admin/products');
  redirect('/admin/products');
}

export async function createCategory(formData: FormData): Promise<void> {
  const name = String(formData.get('name') ?? '').trim();
  if (!name) {
    return;
  }
  await serverApiFetch('/products/categories', {
    method: 'POST',
    body: JSON.stringify({ name }),
  });
  revalidatePath('/admin/products/new');
  revalidatePath('/admin/products');
}
