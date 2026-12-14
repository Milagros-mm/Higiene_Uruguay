import React from "react";
import { redirect } from "next/navigation";
import { auth } from "@/backend/auth/auth";
import { prisma } from "@/backend/db/prisma";
import { verifyAdminAccess } from "@/backend/auth/requireAdmin";
import { AdminShell } from "@/frontend/components/admin/AdminShell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const sessionUser = session?.user as { id?: string; role?: string } | undefined;

  if (!sessionUser?.id) {
    redirect("/login?callbackUrl=/admin");
  }

  const access = await verifyAdminAccess(sessionUser, (id) =>
    prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, role: true },
    }),
  );

  if (!access.ok) {
    if (access.status === 401) {
      redirect("/login?callbackUrl=/admin");
    }
    redirect("/");
  }

  return <AdminShell>{children}</AdminShell>;
}
