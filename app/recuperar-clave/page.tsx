"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import {
  Mail,
  CheckCircle2,
  ArrowLeft,
  AlertCircle,
  Loader2,
  KeyRound,
  Eye,
  EyeOff,
} from "lucide-react";

type RecoveryStep = "request" | "verify" | "done";

const MIN_PASSWORD_LENGTH = 8;

export default function RecuperarClavePage() {
  const [step, setStep] = useState<RecoveryStep>("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setInfoMessage("");

    if (!email.trim()) return;
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || "No se pudo procesar la solicitud.");
        return;
      }

      setInfoMessage(
        data.message ||
          "Si el correo está registrado, te enviamos un código de 6 dígitos que vence en 10 minutos.",
      );
      setStep("verify");
    } catch (err) {
      console.error("Error al solicitar código OTP:", err);
      setErrorMessage("Ocurrió un problema de conexión. Por favor, intentá nuevamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");

    if (!/^\d{6}$/.test(code.trim())) {
      setErrorMessage("Ingresá el código numérico de 6 dígitos.");
      return;
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setErrorMessage(`La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`);
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Las contraseñas no coinciden.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code: code.trim(),
          newPassword,
          confirmPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.error || "No se pudo restablecer la contraseña.");
        return;
      }

      setStep("done");
    } catch (err) {
      console.error("Error al restablecer clave:", err);
      setErrorMessage("Ocurrió un problema de conexión. Por favor, intentá nuevamente.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8 sm:py-12 flex items-center justify-center">
        <div className="w-full max-w-lg mx-auto">
          <div className="mb-6">
            <Breadcrumbs
              items={[
                { label: "Inicio", href: "/" },
                { label: "Mi Cuenta", href: "/cuenta" },
                { label: "Recuperar Contraseña" },
              ]}
            />
          </div>

          <h1 className="text-3xl font-bold text-center text-brand-blue tracking-tight mb-2">
            Recuperar contraseña
          </h1>
          <p className="text-sm text-slate-500 text-center mb-8">
            {step === "request"
              ? "Ingresá tu correo electrónico para recibir un código de verificación de un solo uso."
              : step === "verify"
                ? "Ingresá el código de 6 dígitos que enviamos a tu correo y elegí tu nueva contraseña."
                : "Tu contraseña fue actualizada correctamente."}
          </p>

          {step === "done" ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-xs text-center space-y-6">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">Contraseña actualizada</h2>
                <p className="text-sm text-slate-600 leading-relaxed max-w-sm mx-auto">
                  Ya podés ingresar a tu cuenta usando tu nueva contraseña.
                </p>
              </div>

              <div className="pt-2">
                <Link
                  href="/login"
                  className="inline-flex w-full sm:w-auto px-8 py-3 rounded-full bg-brand-cyan text-white font-bold text-sm hover:bg-brand-cyan-dark transition-all text-center justify-center"
                >
                  Ir a iniciar sesión
                </Link>
              </div>
            </div>
          ) : step === "verify" ? (
            <form
              onSubmit={handleResetPassword}
              className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5"
            >
              {infoMessage && (
                <div className="p-4 rounded-2xl bg-cyan-50 border border-cyan-200 text-cyan-900 text-xs leading-relaxed">
                  {infoMessage}
                </div>
              )}

              {errorMessage && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="otp-code" className="block text-sm font-medium text-slate-700">
                  Código de 6 dígitos
                </label>
                <div className="relative">
                  <input
                    id="otp-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="000000"
                    className="w-full h-12 pl-11 pr-4 rounded-xl border border-slate-200 bg-white text-slate-800 text-base tracking-[0.3em] font-semibold placeholder:text-slate-300 focus:outline-none focus:border-brand-cyan focus:ring-2 focus:ring-brand-cyan/20 transition-all"
                  />
                  <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                </div>
                <p className="text-xs text-slate-500">
                  El código vence en 10 minutos, sirve una sola vez y se bloquea tras 5 intentos
                  fallidos.
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="new-password" className="block text-sm font-medium text-slate-700">
                  Nueva contraseña
                </label>
                <div className="relative">
                  <input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full h-12 pl-4 pr-11 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm placeholder:text-slate-400 focus:outline-none focus:border-brand-cyan focus:ring-2 focus:ring-brand-cyan/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                    aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
                  >
                    {showPassword ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="confirm-new-password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Confirmar nueva contraseña
                </label>
                <input
                  id="confirm-new-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repetí tu nueva contraseña"
                  className="w-full h-12 px-4 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm placeholder:text-slate-400 focus:outline-none focus:border-brand-cyan focus:ring-2 focus:ring-brand-cyan/20 transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 rounded-full bg-brand-cyan hover:bg-brand-cyan-dark text-white font-bold tracking-wider text-sm transition-all shadow-xs hover:shadow-md cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>ACTUALIZANDO...</span>
                  </>
                ) : (
                  <span>RESTABLECER CONTRASEÑA</span>
                )}
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage("");
                    setCode("");
                    setStep("request");
                  }}
                  className="text-xs text-slate-500 hover:text-brand-cyan hover:underline cursor-pointer"
                >
                  Pedir un nuevo código o cambiar de correo
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleRequestOtp}
              className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5"
            >
              {errorMessage && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div className="space-y-1.5">
                <label
                  htmlFor="recovery-email"
                  className="block text-sm font-medium text-slate-700"
                >
                  Email registrado
                </label>
                <div className="relative">
                  <input
                    id="recovery-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ej.: tunombre@email.com"
                    className="w-full h-12 pl-11 pr-4 rounded-xl border border-slate-200 bg-white text-slate-800 text-sm placeholder:text-slate-400 focus:outline-none focus:border-brand-cyan focus:ring-2 focus:ring-brand-cyan/20 transition-all"
                  />
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 rounded-full bg-brand-cyan hover:bg-brand-cyan-dark text-white font-bold tracking-wider text-sm transition-all shadow-xs hover:shadow-md cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>ENVIANDO CÓDIGO...</span>
                  </>
                ) : (
                  <span>ENVIAR CÓDIGO</span>
                )}
              </button>

              <div className="text-center pt-2">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs text-brand-cyan hover:text-brand-cyan-dark hover:underline font-medium"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Regresar a Iniciar sesión</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
