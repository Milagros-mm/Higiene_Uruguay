export const ROLE_SUPER_ADMIN = "SUPER_ADMIN";
export const ROLE_ADMIN = "ADMIN";
export const ROLE_CUSTOMER = "CUSTOMER";

/** Returns true for roles authorized to access admin surfaces (ADMIN and SUPER_ADMIN). */
export function isAdminRole(role?: string | null): boolean {
  return role === ROLE_ADMIN || role === ROLE_SUPER_ADMIN;
}

/** Returns true exclusively for SUPER_ADMIN. */
export function isSuperAdminRole(role?: string | null): boolean {
  return role === ROLE_SUPER_ADMIN;
}
