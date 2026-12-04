import NextAuth from "next-auth";
import { authConfig } from "./backend/auth/auth.config";

export default NextAuth(authConfig).auth;

export const config = {
  // Restrict auth middleware strictly to private routes so public catalog pages stay fast under high traffic.
  matcher: ["/admin/:path*", "/cuenta/:path*"],
};
