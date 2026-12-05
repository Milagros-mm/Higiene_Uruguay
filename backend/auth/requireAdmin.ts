import { NextResponse } from "next/server";
import { auth } from "@/backend/auth/auth";

export interface AdminSessionUser {
  id: string;
  email?: string | null;
  name?: string | null;
  role: string;
}

export async function requireAdmin(): Promise<
  { user: AdminSessionUser; errorResponse: null } | { user: null; errorResponse: NextResponse }
> {
  const session = await auth();
  const user = session?.user as AdminSessionUser | undefined;

  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "No autenticado" }, { status: 401 }),
    };
  }

  if (user.role !== "ADMIN") {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Acceso denegado" }, { status: 403 }),
    };
  }

  return { user, errorResponse: null };
}
