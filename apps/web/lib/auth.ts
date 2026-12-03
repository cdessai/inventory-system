import { AuthUserDto } from '@inventory/shared-types';
import { serverApiFetch } from './server-api';

export async function getCurrentUser(): Promise<AuthUserDto | null> {
  try {
    const data = await serverApiFetch<{ user: AuthUserDto }>('/auth/me');
    return data.user;
  } catch {
    return null;
  }
}
