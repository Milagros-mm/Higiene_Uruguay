"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  X,
  ChevronDown,
  Phone,
  Clock,
  User,
  Package,
  LogOut,
  LogIn,
  Percent,
  LayoutDashboard,
} from "lucide-react";
import { isAdminRole } from "@/backend/auth/roles";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { getVisibleCategoriesWithProducts } from "@/frontend/services/storeData";
import { formatHoursLines } from "@/frontend/utils/store";
import {
  toSafeHttpUrl,
  toSafeIdSegment,
  toSafeImageSrc,
  toSafeTelHref,
} from "@/frontend/utils/safeUrl";

interface MobileNavDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
}

export function MobileNavDrawer({ isOpen, onClose, triggerRef }: MobileNavDrawerProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { rubros, subrubros, productos, storeConfig } = useAdminCatalog();

  const [expandedRubroId, setExpandedRubroId] = useState<string | null>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  // Misma fuente que escritorio: rubros activos con productos visibles, orden alfabético, sin cantidades ni "Otros"
  const categories = useMemo(
    () => getVisibleCategoriesWithProducts(rubros, subrubros, productos).filter((c) => !c.isOther),
    [rubros, subrubros, productos],
  );

  const isAuthenticated = status === "authenticated" && Boolean(session?.user);
  const isAdmin =
    isAuthenticated && isAdminRole((session?.user as { role?: string } | undefined)?.role);
  const firstName = (session?.user?.name || "Cliente").trim().split(" ")[0];

  // Bloquear scroll de fondo mientras el drawer está abierto
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Llevar foco al botón cerrar al abrir
    requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Escape y Focus Trap dentro del drawer
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        triggerRef?.current?.focus();
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen) return null;

  const showPublicPhone =
    Boolean(storeConfig.mostrarTelefonoPublico) && Boolean(storeConfig.telefono?.trim());
  const phoneDisplay = showPublicPhone ? storeConfig.telefono.trim() : "";
  const phoneHref = phoneDisplay ? toSafeTelHref(phoneDisplay) : "";
  const hoursLines = formatHoursLines(storeConfig.horarios);
  const instagramUrl = toSafeHttpUrl(storeConfig.instagram);
  const facebookUrl = toSafeHttpUrl(storeConfig.facebook);

  const handleNuestraTienda = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    onClose();
    if (pathname === "/") {
      const el = document.getElementById("nuestra-tienda");
      if (el) {
        el.scrollIntoView({ behavior: "smooth" });
        window.history.pushState(null, "", "/#nuestra-tienda");
        return;
      }
    }
    router.push("/#nuestra-tienda");
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex"
      role="dialog"
      aria-modal="true"
      aria-label="Menú de navegación"
    >
      {/* Capa oscura */}
      <div
        onClick={() => {
          onClose();
          triggerRef?.current?.focus();
        }}
        className="fixed inset-0 bg-slate-950/55 transition-opacity"
        aria-hidden="true"
      />

      {/* Panel lateral izquierdo: 85% ancho, máximo 360px */}
      <div
        ref={drawerRef}
        className="relative z-10 w-[85vw] max-w-[360px] h-full bg-white shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Cabecera: Logo + redes discretas (si están cargadas) + Cerrar (48x48) */}
        <div className="shrink-0 bg-white border-b border-slate-200">
          {(instagramUrl || facebookUrl) && (
            <div className="px-4 py-1.5 bg-slate-50 border-b border-slate-100 flex items-center gap-3 text-slate-500">
              {instagramUrl && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="p-1 hover:text-brand-cyan transition-colors"
                >
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </a>
              )}
              {facebookUrl && (
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="p-1 hover:text-brand-cyan transition-colors"
                >
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                    <path d="M22.675 0h-21.35c-.732 0-1.325.593-1.325 1.325v21.351c0 .731.593 1.324 1.325 1.324h11.495v-9.294h-3.128v-3.622h3.128v-2.671c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12v9.293h6.116c.73 0 1.323-.593 1.323-1.325v-21.35c0-.732-.593-1.325-1.325-1.325z" />
                  </svg>
                </a>
              )}
            </div>
          )}

          <div className="px-4 h-16 flex items-center justify-between">
            <Link href="/" onClick={onClose} className="flex items-center min-w-0">
              {storeConfig.logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={toSafeImageSrc(storeConfig.logoUrl, "/logotipo.png")}
                  alt={storeConfig.nombre || "Higiene Uruguay"}
                  className="h-9 w-auto max-w-[180px] object-contain"
                />
              ) : (
                <span className="font-display font-bold text-base text-brand-blue truncate">
                  {storeConfig.nombre || "Higiene Uruguay"}
                </span>
              )}
            </Link>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => {
                onClose();
                triggerRef?.current?.focus();
              }}
              aria-label="Cerrar menú"
              className="h-12 w-12 -mr-2 flex items-center justify-center rounded-lg text-slate-600 hover:text-brand-blue hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Contenido scrolleable con barra fina sin flechas */}
        <div className="flex-1 overflow-y-auto thin-scrollbar divide-y divide-slate-100">
          {/* 1. Categorías con acordeón de a uno */}
          <div className="py-2">
            <div className="px-4 py-2 text-xs font-semibold text-slate-500">Categorías</div>
            <div>
              {categories.map((cat) => {
                const hasSubs = cat.subcategories.length > 0;
                const isExpanded = expandedRubroId === cat.id;

                if (!hasSubs) {
                  return (
                    <Link
                      key={toSafeIdSegment(cat.id)}
                      href={`/catalogo?rubro=${toSafeIdSegment(cat.slug)}`}
                      onClick={onClose}
                      className="min-h-[48px] px-4 flex items-center justify-between text-sm font-medium text-brand-blue hover:bg-slate-50 hover:text-brand-cyan transition-colors"
                    >
                      <span>{cat.name}</span>
                    </Link>
                  );
                }

                return (
                  <div key={cat.id}>
                    <button
                      type="button"
                      onClick={() => setExpandedRubroId(isExpanded ? null : cat.id)}
                      aria-expanded={isExpanded}
                      className="w-full min-h-[48px] px-4 flex items-center justify-between text-sm font-medium text-brand-blue hover:bg-slate-50 transition-colors cursor-pointer text-left"
                    >
                      <span>{cat.name}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 transition-transform ${
                          isExpanded ? "rotate-180 text-brand-cyan" : ""
                        }`}
                      />
                    </button>

                    {isExpanded && (
                      <div className="bg-slate-50/80 border-y border-slate-100 py-1">
                        <Link
                          href={`/catalogo?rubro=${encodeURIComponent(cat.slug)}`}
                          onClick={onClose}
                          className="min-h-[48px] pl-7 pr-4 flex items-center text-sm font-semibold text-brand-cyan hover:bg-slate-100/80 transition-colors"
                        >
                          Ver todo {cat.name}
                        </Link>
                        {cat.subcategories.map((sub) => (
                          <Link
                            key={sub.id}
                            href={`/catalogo?rubro=${encodeURIComponent(cat.slug)}&subrubro=${encodeURIComponent(sub.slug)}`}
                            onClick={onClose}
                            className="min-h-[48px] pl-7 pr-4 flex items-center text-sm text-slate-700 hover:text-brand-cyan hover:bg-slate-100/80 transition-colors"
                          >
                            {sub.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Secciones principales */}
          <div className="py-2">
            <Link
              href="/catalogo?ofertas=true"
              onClick={onClose}
              className="min-h-[48px] px-4 flex items-center gap-2 text-sm font-semibold text-[#0e7490] bg-cyan-50/60 hover:bg-cyan-100/60 transition-colors"
            >
              <Percent className="w-4 h-4 text-[#0891b2] shrink-0" />
              <span>Ofertas</span>
            </Link>
            <Link
              href="/catalogo"
              onClick={onClose}
              className="min-h-[48px] px-4 flex items-center text-sm font-medium text-brand-blue hover:bg-slate-50 hover:text-brand-cyan transition-colors"
            >
              Catálogo
            </Link>
            <Link
              href="/catalogo?destacados=true"
              onClick={onClose}
              className="min-h-[48px] px-4 flex items-center text-sm font-medium text-brand-blue hover:bg-slate-50 hover:text-brand-cyan transition-colors"
            >
              Destacados
            </Link>
            <Link
              href="/marcas"
              onClick={onClose}
              className="min-h-[48px] px-4 flex items-center text-sm font-medium text-brand-blue hover:bg-slate-50 hover:text-brand-cyan transition-colors"
            >
              Marcas
            </Link>
            <Link
              href="/mayoristas"
              onClick={onClose}
              className="min-h-[48px] px-4 flex items-center text-sm font-medium text-brand-blue hover:bg-slate-50 hover:text-brand-cyan transition-colors"
            >
              Cotización mayorista
            </Link>
            <Link
              href="/#nuestra-tienda"
              onClick={handleNuestraTienda}
              className="min-h-[48px] px-4 flex items-center text-sm font-medium text-brand-blue hover:bg-slate-50 hover:text-brand-cyan transition-colors"
            >
              Nuestra tienda
            </Link>
          </div>

          {/* 3. Horarios y teléfono (si está habilitado) */}
          <div className="p-4 space-y-2.5 bg-slate-50/70 text-xs text-slate-600">
            <div className="font-semibold text-slate-500">
              {showPublicPhone && phoneHref ? "Contacto y horarios" : "Horarios de atención"}
            </div>
            {showPublicPhone && phoneHref && (
              <a
                href={phoneHref}
                className="min-h-[44px] flex items-center gap-2.5 text-sm text-slate-700 hover:text-brand-cyan transition-colors"
              >
                <Phone className="w-4 h-4 text-brand-cyan shrink-0" />
                <span>{phoneDisplay}</span>
              </a>
            )}
            <div className="flex items-start gap-2.5 pt-1 text-xs text-slate-600">
              <Clock className="w-4 h-4 text-brand-cyan shrink-0 mt-0.5" />
              <div className="space-y-0.5 leading-relaxed">
                {hoursLines.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Pie fijo del menú: Cuenta siempre visible sin scrollear */}
        <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-3">
          {!isAuthenticated ? (
            <div className="flex items-center justify-between gap-2 text-sm">
              <Link
                href="/login"
                onClick={onClose}
                className="inline-flex items-center gap-2 font-semibold text-brand-blue hover:text-brand-cyan transition-colors py-1"
              >
                <LogIn className="w-4 h-4 text-brand-cyan shrink-0" />
                <span>Iniciar sesión</span>
              </Link>
              <span className="text-slate-300">/</span>
              <Link
                href="/registro"
                onClick={onClose}
                className="font-medium text-slate-600 hover:text-brand-cyan transition-colors py-1"
              >
                Crear cuenta
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={onClose}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-brand-cyan" />
                  <span>Ir al panel admin</span>
                </Link>
              )}
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-500">Hola, {firstName}</div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <Link
                      href="/cuenta"
                      onClick={onClose}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:text-brand-cyan py-1"
                    >
                      <User className="w-3.5 h-3.5 text-brand-cyan" />
                      <span>Mi cuenta</span>
                    </Link>
                    <Link
                      href="/cuenta?tab=pedidos"
                      onClick={onClose}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-blue hover:text-brand-cyan py-1"
                    >
                      <Package className="w-3.5 h-3.5 text-brand-cyan" />
                      <span>Mis pedidos</span>
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      signOut({ callbackUrl: "/" });
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700 py-1 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Salir</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
