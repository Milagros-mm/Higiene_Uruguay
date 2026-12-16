import { isAdminRole } from "@/backend/auth/requireAdmin";

export type RouteAccessDecision =
  | { action: "allow" }
  | { action: "redirect_login" }
  | { action: "redirect_home" }
  | { action: "deny_api"; status: 401 | 403; message: string };

const PRIVATE_MODE_OPEN_PREFIXES = ["/login", "/recuperar-clave", "/api/health", "/api/sync"];

function isPublicAuthEndpoint(pathname: string): boolean {
  if (pathname === "/api/auth/register") return false;
  return pathname.startsWith("/api/auth");
}

/**
 * Evaluates route access for both normal public mode and pre-launch private mode
 * (SITE_PRIVATE_MODE=true), where only ADMIN and SUPER_ADMIN users can browse the store.
 */
export function evaluateRouteAccess(params: {
  pathname: string;
  isLoggedIn: boolean;
  role?: string | null;
  isPrivateMode: boolean;
}): RouteAccessDecision {
  const { pathname, isLoggedIn, role, isPrivateMode } = params;
  const isAdmin = isLoggedIn && isAdminRole(role);

  if (!isPrivateMode) {
    if (pathname.startsWith("/admin")) {
      if (!isLoggedIn) return { action: "redirect_login" };
      if (!isAdmin) return { action: "redirect_home" };
      return { action: "allow" };
    }

    if (pathname.startsWith("/cuenta") && !isLoggedIn) {
      return { action: "redirect_login" };
    }

    return { action: "allow" };
  }

  // Pre-launch private mode: keep sync, health, login, password recovery and NextAuth endpoints open.
  if (
    isPublicAuthEndpoint(pathname) ||
    PRIVATE_MODE_OPEN_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )
  ) {
    return { action: "allow" };
  }

  if (pathname.startsWith("/api/")) {
    if (!isLoggedIn) {
      return {
        action: "deny_api",
        status: 401,
        message: "Tienda en preparación. Iniciá sesión como administrador.",
      };
    }
    if (!isAdmin) {
      return {
        action: "deny_api",
        status: 403,
        message: "Acceso restringido a administradores durante la preparación.",
      };
    }
    return { action: "allow" };
  }

  if (!isAdmin) {
    return { action: "redirect_login" };
  }

  return { action: "allow" };
}
