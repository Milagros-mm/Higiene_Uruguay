import NextAuth from "next-auth";
import { authConfig } from "./backend/auth/auth.config";

export default NextAuth(authConfig).auth;

export const config = {
  // Match all app/API routes except static assets so SITE_PRIVATE_MODE can protect the store when enabled.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
