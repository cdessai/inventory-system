import { Role } from '@inventory/shared-types';

export const AREA_ROLES = {
  admin: [Role.ADMIN, Role.MANAGER],
  pos: [Role.CASHIER, Role.MANAGER, Role.ADMIN],
  reports: [Role.ADMIN, Role.MANAGER],
} as const;

export type Area = keyof typeof AREA_ROLES;

export function canAccess(area: Area, role: Role): boolean {
  return (AREA_ROLES[area] as readonly Role[]).includes(role);
}
