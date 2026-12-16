import type { NextAuthConfig } from "next-auth";
import { NextResponse } from "next/server";
import { evaluateRouteAccess } from "@/backend/auth/siteAccess";

export const authConfig = {
  trustHost: true,
  providers: [],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = Boolean(auth?.user);
      const role = (auth?.user as { role?: string } | undefined)?.role;
      const pathname = nextUrl.pathname;
      const isPrivateMode = process.env.SITE_PRIVATE_MODE === "true";

      const decision = evaluateRouteAccess({
        pathname,
        isLoggedIn,
        role,
        isPrivateMode,
      });

      if (decision.action === "allow") {
        return true;
      }

      if (decision.action === "deny_api") {
        return NextResponse.json({ error: decision.message }, { status: decision.status });
      }

      if (decision.action === "redirect_home") {
        return Response.redirect(new URL("/", nextUrl));
      }

      // redirect_login
      const loginUrl = new URL("/login", nextUrl);
      if (isPrivateMode && isLoggedIn) {
        loginUrl.searchParams.set("error", "AccessDenied");
      } else if (pathname !== "/" && pathname !== "/login") {
        loginUrl.searchParams.set("callbackUrl", pathname + nextUrl.search);
      }
      return Response.redirect(loginUrl);
    },
    jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role || "CUSTOMER";
        token.phone = (user as { phone?: string | null }).phone || null;
      }
      if (trigger === "update" && session) {
        token.name = session.name ?? token.name;
        token.phone = session.phone ?? token.phone;
      }
      return token;
    },
    session({ session, token }) {
      if (token && session.user) {
        session.user.id = (token.id as string) || session.user.id;
        (session.user as unknown as { role?: string }).role = token.role as string;
        (session.user as unknown as { phone?: string | null }).phone = token.phone as string | null;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
