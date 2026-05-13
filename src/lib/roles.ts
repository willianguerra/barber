export const USER_ROLES = {
  ADMIN: 'admin',
  CLIENTE: 'cliente'
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

export function isUserRole(role: unknown): role is UserRole {
  return role === USER_ROLES.ADMIN || role === USER_ROLES.CLIENTE;
}
