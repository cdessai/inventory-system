'use server';

import { revalidatePath } from 'next/cache';
import { AdjustStockDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';

export async function adjustStock(formData: FormData): Promise<void> {
  const payload: AdjustStockDto = {
    productId: String(formData.get('productId') ?? ''),
    delta: Number(formData.get('delta') ?? 0),
    reason: String(formData.get('reason') ?? '').trim(),
  };
  await serverApiFetch('/inventory/adjust', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  revalidatePath('/admin/inventory');
  revalidatePath('/admin/inventory/movements');
  revalidatePath('/admin');
}

export async function updateThresholds(productId: string, formData: FormData): Promise<void> {
  const reorderThreshold = formData.get('reorderThreshold');
  const reorderQuantity = formData.get('reorderQuantity');
  await serverApiFetch(`/inventory/${productId}/thresholds`, {
    method: 'PATCH',
    body: JSON.stringify({
      reorderThreshold: reorderThreshold ? Number(reorderThreshold) : undefined,
      reorderQuantity: reorderQuantity ? Number(reorderQuantity) : undefined,
    }),
  });
  revalidatePath('/admin/inventory');
}
