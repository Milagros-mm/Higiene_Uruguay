import bcrypt from "bcryptjs";
import { prisma } from "@/backend/db/prisma";
import { isAdminRole } from "@/backend/auth/roles";

export const DELETE_CONFIRMATION_PHRASE = "ELIMINAR";

const CLOSED_ORDER_STATUSES = new Set(["entregado", "cancelado"]);

/**
 * Returns true when an order status is still active/pending and must block account deletion.
 */
export function isBlockingOrderStatus(status: string | null | undefined): boolean {
  const normalized = (status || "").trim().toLowerCase();
  if (!normalized) return true;
  return !CLOSED_ORDER_STATUSES.has(normalized);
}

export interface AccountDeletionEligibility {
  allowed: boolean;
  code?: "ADMIN_PROTECTED" | "PENDING_ORDERS";
  message?: string;
}

export function evaluateAccountDeletionEligibility(params: {
  role?: string | null;
  activeOrdersCount: number;
}): AccountDeletionEligibility {
  if (isAdminRole(params.role)) {
    return {
      allowed: false,
      code: "ADMIN_PROTECTED",
      message:
        "Las cuentas de administrador no pueden eliminarse desde esta pantalla para proteger el acceso al panel.",
    };
  }

  if (params.activeOrdersCount > 0) {
    return {
      allowed: false,
      code: "PENDING_ORDERS",
      message:
        params.activeOrdersCount === 1
          ? "Tenés 1 pedido pendiente o en curso. Esperá a que se entregue o cancele antes de eliminar tu cuenta."
          : `Tenés ${params.activeOrdersCount} pedidos pendientes o en curso. Esperá a que se entreguen o cancelen antes de eliminar tu cuenta.`,
    };
  }

  return { allowed: true };
}

export type DeleteCustomerAccountResult =
  | { ok: true; deletedAt: Date; preservedOrdersCount: number }
  | { ok: false; status: 400 | 401 | 403 | 404 | 409; error: string };

/**
 * Soft-deletes and anonymizes a customer web account while preserving closed historical orders
 * tagged with `customerDeletedAt` for accounting and post-sale claims support.
 */
export async function deleteCustomerAccount(params: {
  userId: string;
  password?: string;
  confirmationText?: string;
  now?: Date;
}): Promise<DeleteCustomerAccountResult> {
  const now = params.now ?? new Date();
  const user = await prisma.user.findUnique({
    where: { id: params.userId },
    select: {
      id: true,
      role: true,
      email: true,
      password: true,
      deletedAt: true,
    },
  });

  if (!user || user.deletedAt) {
    return { ok: false, status: 404, error: "Cuenta no encontrada o ya eliminada." };
  }

  const userOrders = await prisma.order.findMany({
    where: { userId: user.id },
    select: { id: true, status: true },
  });

  const activeOrdersCount = userOrders.filter((ord) => isBlockingOrderStatus(ord.status)).length;
  const eligibility = evaluateAccountDeletionEligibility({
    role: user.role,
    activeOrdersCount,
  });

  if (!eligibility.allowed) {
    return {
      ok: false,
      status: eligibility.code === "ADMIN_PROTECTED" ? 403 : 409,
      error: eligibility.message || "No se puede eliminar la cuenta en este momento.",
    };
  }

  if (user.password) {
    const providedPassword = (params.password || "").trim();
    if (!providedPassword) {
      return {
        ok: false,
        status: 400,
        error: "Ingresá tu contraseña actual para confirmar la baja de la cuenta.",
      };
    }

    const matches = await bcrypt.compare(providedPassword, user.password);
    if (!matches) {
      return {
        ok: false,
        status: 401,
        error: "La contraseña ingresada es incorrecta.",
      };
    }
  } else {
    const providedPhrase = (params.confirmationText || "").trim().toUpperCase();
    if (providedPhrase !== DELETE_CONFIRMATION_PHRASE) {
      return {
        ok: false,
        status: 400,
        error: `Escribí ${DELETE_CONFIRMATION_PHRASE} para confirmar la baja definitiva de tu cuenta.`,
      };
    }
  }

  const preservedOrdersCount = await prisma.$transaction(async (tx) => {
    // Keep closed orders for accounting/claims, tag them with the deletion date, and unlink the account.
    const updatedOrders = await tx.order.updateMany({
      where: { userId: user.id },
      data: {
        customerDeletedAt: now,
        userId: null,
      },
    });

    await tx.account.deleteMany({ where: { userId: user.id } });
    await tx.session.deleteMany({ where: { userId: user.id } });
    if (user.email) {
      await tx.otpCode.deleteMany({ where: { email: user.email.toLowerCase() } });
    }

    await tx.user.update({
      where: { id: user.id },
      data: {
        deletedAt: now,
        name: null,
        email: null,
        phone: null,
        password: null,
        emailVerified: null,
      },
    });

    return updatedOrders.count;
  });

  return {
    ok: true,
    deletedAt: now,
    preservedOrdersCount,
  };
}
