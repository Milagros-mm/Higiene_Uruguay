import { NextResponse } from "next/server";
import { auth } from "@/backend/auth/auth";
import { prisma } from "@/backend/db/prisma";

export const ROLE_SUPER_ADMIN = "SUPER_ADMIN";
export const ROLE_ADMIN = "ADMIN";
export const ROLE_CUSTOMER = "CUSTOMER";

export interface AdminSessionUser {
  id: string;
  email?: string | null;
  name?: string | null;
  role: string;
}

export type AdminAccessResult =
  { ok: true; user: AdminSessionUser } | { ok: false; status: 401 | 403; error: string };

type FindUserByIdFn = (id: string) => Promise<AdminSessionUser | null>;

export function isAdminRole(role?: string | null): boolean {
  return role === ROLE_ADMIN || role === ROLE_SUPER_ADMIN;
}

export function isSuperAdminRole(role?: string | null): boolean {
  return role === ROLE_SUPER_ADMIN;
}

/**
 * Verifies admin authorization strictly on the server against the database
 * so revoked privileges or forged client state cannot bypass access control.
 */
export async function verifyAdminAccess(
  sessionUser: Partial<AdminSessionUser> | null | undefined,
  findUserById: FindUserByIdFn,
): Promise<AdminAccessResult> {
  if (!sessionUser?.id) {
    return { ok: false, status: 401, error: "No autenticado" };
  }

  const dbUser = await findUserById(sessionUser.id);
  if (!dbUser || !isAdminRole(dbUser.role)) {
    return { ok: false, status: 403, error: "Acceso denegado" };
  }

  return { ok: true, user: dbUser };
}

/**
 * Verifies SUPER_ADMIN authorization strictly against the database.
 */
export async function verifySuperAdminAccess(
  sessionUser: Partial<AdminSessionUser> | null | undefined,
  findUserById: FindUserByIdFn,
): Promise<AdminAccessResult> {
  if (!sessionUser?.id) {
    return { ok: false, status: 401, error: "No autenticado" };
  }

  const dbUser = await findUserById(sessionUser.id);
  if (!dbUser || !isSuperAdminRole(dbUser.role)) {
    return {
      ok: false,
      status: 403,
      error: "Solo el Super Administrador puede realizar esta acción",
    };
  }

  return { ok: true, user: dbUser };
}

async function findUserRoleById(id: string): Promise<AdminSessionUser | null> {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
    },
  });
}

export async function requireAdmin(): Promise<
  { user: AdminSessionUser; errorResponse: null } | { user: null; errorResponse: NextResponse }
> {
  const session = await auth();
  const sessionUser = session?.user as Partial<AdminSessionUser> | undefined;

  const result = await verifyAdminAccess(sessionUser, findUserRoleById);

  if (!result.ok) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: result.error }, { status: result.status }),
    };
  }

  return { user: result.user, errorResponse: null };
}

export async function requireSuperAdmin(): Promise<
  { user: AdminSessionUser; errorResponse: null } | { user: null; errorResponse: NextResponse }
> {
  const session = await auth();
  const sessionUser = session?.user as Partial<AdminSessionUser> | undefined;

  const result = await verifySuperAdminAccess(sessionUser, findUserRoleById);

  if (!result.ok) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: result.error }, { status: result.status }),
    };
  }

  return { user: result.user, errorResponse: null };
}
