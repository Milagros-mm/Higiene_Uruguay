import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  providers: [],
  pages: {
    signIn: "/login",
  },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = Boolean(auth?.user);
      const role = (auth?.user as { role?: string } | undefined)?.role;
      const pathname = nextUrl.pathname;

      if (pathname.startsWith("/admin")) {
        if (!isLoggedIn) return false;
        if (role !== "ADMIN" && role !== "SUPER_ADMIN") {
          return Response.redirect(new URL("/", nextUrl));
        }
        return true;
      }

      if (pathname.startsWith("/cuenta")) {
        return isLoggedIn;
      }

      return true;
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
