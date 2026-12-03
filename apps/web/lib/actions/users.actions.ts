'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { CreateUserDto, Role, UpdateUserDto } from '@inventory/shared-types';
import { serverApiFetch } from '@/lib/server-api';

export async function createUser(formData: FormData): Promise<void> {
  const payload: CreateUserDto = {
    email: String(formData.get('email') ?? '').trim(),
    password: String(formData.get('password') ?? ''),
    firstName: String(formData.get('firstName') ?? '').trim(),
    lastName: String(formData.get('lastName') ?? '').trim(),
    role: (formData.get('role') as Role) || Role.CASHIER,
  };
  await serverApiFetch('/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  revalidatePath('/admin/users');
  redirect('/admin/users');
}

export async function updateUser(id: string, formData: FormData): Promise<void> {
  const payload: UpdateUserDto = {
    firstName: String(formData.get('firstName') ?? '').trim(),
    lastName: String(formData.get('lastName') ?? '').trim(),
    role: (formData.get('role') as Role) || undefined,
    isActive: formData.get('isActive') === 'on',
  };
  await serverApiFetch(`/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  revalidatePath('/admin/users');
  revalidatePath(`/admin/users/${id}/edit`);
  redirect('/admin/users');
}

export async function deleteUser(id: string): Promise<void> {
  await serverApiFetch(`/users/${id}`, { method: 'DELETE' });
  revalidatePath('/admin/users');
  redirect('/admin/users');
}

export async function resetPassword(id: string, formData: FormData): Promise<void> {
  const password = String(formData.get('password') ?? '');
  await serverApiFetch(`/users/${id}/password`, {
    method: 'PATCH',
    body: JSON.stringify({ password }),
  });
  revalidatePath(`/admin/users/${id}/edit`);
  redirect(`/admin/users/${id}/edit`);
}
