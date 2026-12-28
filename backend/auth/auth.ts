import NextAuth, { type NextAuthConfig } from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { prisma } from "@/backend/db/prisma";
import { authConfig } from "./auth.config";
import { AUTH_RATE_LIMITS, checkRateLimit } from "./rateLimit";
import { isAdminRole } from "./requireAdmin";

const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60; // 8 hours
const SESSION_UPDATE_AGE_SECONDS = 15 * 60; // 15 minutes
const IS_PRODUCTION = process.env.NODE_ENV === "production";

const googleClientId = process.env.AUTH_GOOGLE_ID?.trim();
const googleClientSecret = process.env.AUTH_GOOGLE_SECRET?.trim();

const providers: NextAuthConfig["providers"] = [
  Credentials({
    name: "Credenciales",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Contraseña", type: "password" },
    },
    async authorize(credentials) {
      if (!credentials?.email || !credentials?.password) {
        return null;
      }

      const email = String(credentials.email).toLowerCase().trim();
      const password = String(credentials.password);

      const rateLimit = await checkRateLimit(`auth:login:${email}`, AUTH_RATE_LIMITS.loginByEmail);
      if (!rateLimit.allowed) {
        return null;
      }

      try {
        const user = await prisma.user.findUnique({
          where: { email },
        });

        if (!user || user.deletedAt || !user.password) {
          return null;
        }

        const passwordsMatch = await bcrypt.compare(password, user.password);
        if (!passwordsMatch) {
          return null;
        }

        if (process.env.SITE_PRIVATE_MODE === "true" && !isAdminRole(user.role)) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
        };
      } catch (error) {
        console.error("Error en authorize de NextAuth:", error);
        return null;
      }
    },
  }),
];

if (googleClientId && googleClientSecret) {
  providers.push(
    Google({
      clientId: googleClientId,
      clientSecret: googleClientSecret,
      allowDangerousEmailAccountLinking: true,
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
    maxAge: SESSION_MAX_AGE_SECONDS,
    updateAge: SESSION_UPDATE_AGE_SECONDS,
  },
  cookies: {
    sessionToken: {
      name: IS_PRODUCTION ? "__Secure-authjs.session-token" : "authjs.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: IS_PRODUCTION,
        maxAge: SESSION_MAX_AGE_SECONDS,
      },
    },
  },
  ...authConfig,
  providers,
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account }) {
      const email = user.email?.toLowerCase().trim();
      if (email) {
        const dbUser = await prisma.user.findUnique({
          where: { email },
          select: { role: true, deletedAt: true },
        });
        if (dbUser?.deletedAt) {
          return false;
        }
        if (process.env.SITE_PRIVATE_MODE === "true" && account?.provider === "google") {
          if (!dbUser || !isAdminRole(dbUser.role)) {
            return false;
          }
        }
      } else if (process.env.SITE_PRIVATE_MODE === "true" && account?.provider === "google") {
        return false;
      }
      return true;
    },
  },
});
