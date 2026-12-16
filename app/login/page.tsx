"use client";

import React, { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import { Eye, EyeOff, AlertCircle, Loader2 } from "lucide-react";

function getSafeCallbackUrl(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^\/(?!\/)/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const explicitCallback = getSafeCallbackUrl(searchParams.get("callbackUrl"));
  const authErrorParam = searchParams.get("error");
  const isPrivateMode = process.env.NEXT_PUBLIC_SITE_PRIVATE_MODE === "true";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [errorMessage, setErrorMessage] = useState(() =>
    authErrorParam === "AccessDenied"
      ? "Acceso restringido. Iniciá sesión con una cuenta de administrador autorizada."
      : "",
  );

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/providers", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Record<string, unknown> | null) => {
        if (!cancelled && data && "google" in data) {
          setGoogleEnabled(true);
        }
      })
      .catch(() => {
        // Ignore provider probe errors
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    try {
      const res = await signIn("credentials", {
        email: email.trim().toLowerCase(),
        password,
        redirect: false,
      });

      if (res?.error) {
        setErrorMessage(
          "El correo o la contraseña son incorrectos. Por favor, verificá tus datos.",
        );
        setIsLoading(false);
        return;
      }

      let destination = explicitCallback;
      if (!destination) {
        const sessionRes = await fetch("/api/auth/session", { cache: "no-store" }).catch(
          () => null,
        );
        const sessionData = sessionRes?.ok
          ? ((await sessionRes.json().catch(() => null)) as { user?: { role?: string } } | null)
          : null;
        const userRole = sessionData?.user?.role;
        destination = userRole === "ADMIN" || userRole === "SUPER_ADMIN" ? "/admin" : "/cuenta";
      }

      router.push(destination);
      router.refresh();
    } catch (err) {
      console.error("Error al iniciar sesión:", err);
      setErrorMessage("Ocurrió un error inesperado. Por favor, intentá nuevamente.");
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto">
      {/* Migas de Pan (Breadcrumbs) */}
      <div className="mb-6">
        <Breadcrumbs
          items={[
            { label: "Inicio", href: "/" },
            { label: "Mi Cuenta", href: "/cuenta" },
            { label: "Iniciar sesión" },
          ]}
        />
      </div>

      {/* Tarjeta de inicio de sesión */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        {/* Título de la sección */}
        <h1 className="text-2xl sm:text-3xl font-bold text-center text-brand-blue tracking-tight mb-2">
          Iniciá sesión
        </h1>
        <p className="text-sm text-slate-500 text-center mb-6">
          Ingresá tus credenciales para acceder a tu cuenta
        </p>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {isPrivateMode && (
            <div className="p-3.5 rounded-2xl bg-cyan-50 border border-cyan-200 text-cyan-950 text-xs leading-relaxed">
              <strong>Tienda en preparación:</strong> el acceso está habilitado únicamente para
              administradores autorizados.
            </div>
          )}
          {errorMessage && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Email */}
          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="ej.: tunombre@email.com"
              className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm placeholder:text-slate-400 focus:outline-none focus:border-brand-cyan focus:ring-2 focus:ring-brand-cyan/20 transition-all"
            />
          </div>

          {/* Contraseña */}
          <div className="space-y-1.5">
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Contraseña
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full h-12 pl-4 pr-11 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm placeholder:text-slate-400 focus:outline-none focus:border-brand-cyan focus:ring-2 focus:ring-brand-cyan/20 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors p-1"
                aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
              >
                {showPassword ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
              </button>
            </div>

            <div className="flex justify-end pt-1">
              <Link
                href="/recuperar-clave"
                className="text-xs text-brand-cyan hover:text-brand-cyan-dark hover:underline transition-colors font-medium"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
          </div>

          {/* Botón Iniciar Sesión (Estilo Cápsula Oficial) */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 rounded-full bg-brand-cyan hover:bg-brand-cyan-dark text-white font-bold tracking-wider text-sm transition-all shadow-xs hover:shadow-md active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>INICIANDO SESIÓN...</span>
                </>
              ) : (
                <span>INICIAR SESIÓN</span>
              )}
            </button>
          </div>

          {/* Botón Google OAuth (solo si está configurado en el servidor) */}
          {googleEnabled && (
            <div className="space-y-3 pt-1">
              <div className="relative flex items-center justify-center">
                <span className="border-t border-slate-200 w-full" />
                <span className="bg-white px-3 text-xs text-slate-400 uppercase tracking-wider shrink-0">
                  o
                </span>
                <span className="border-t border-slate-200 w-full" />
              </div>

              <button
                type="button"
                onClick={() => signIn("google", { callbackUrl: explicitCallback || "/admin" })}
                className="w-full h-11 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                <span>Continuar con Google</span>
              </button>
            </div>
          )}

          {/* Enlace a Registro (oculto en modo privado) */}
          {!isPrivateMode && (
            <div className="text-center pt-2">
              <p className="text-sm text-slate-600">
                ¿No tenés cuenta aún?{" "}
                <Link
                  href={
                    explicitCallback && explicitCallback !== "/cuenta"
                      ? `/registro?callbackUrl=${encodeURIComponent(explicitCallback)}`
                      : "/registro"
                  }
                  className="text-brand-cyan font-bold hover:underline"
                >
                  Crear cuenta
                </Link>
              </p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 sm:py-12 flex items-center justify-center">
        <Suspense fallback={<div className="text-center py-12 text-slate-400">Cargando...</div>}>
          <LoginFormContent />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
