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
  MessageCircle,
  User,
  Package,
  LogOut,
  LogIn,
} from "lucide-react";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { getVisibleCategoriesWithProducts } from "@/frontend/services/storeData";
import { formatHoursLines, STORE } from "@/frontend/utils/store";
import { toSafeIdSegment, toSafeImageSrc, toSafeTelHref } from "@/frontend/utils/safeUrl";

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
  const firstName = (session?.user?.name || "Cliente").trim().split(" ")[0];

  // Notificar al botón flotante de WhatsApp y bloquear scroll de fondo
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("nav-drawer-toggle", { detail: { open: isOpen } }));

    if (isOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      // Llevar foco al botón cerrar al abrir
      requestAnimationFrame(() => {
        closeBtnRef.current?.focus();
      });
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    } else if (triggerRef?.current) {
      // Devolver foco al disparador si estaba abierto
      window.dispatchEvent(new CustomEvent("nav-drawer-toggle", { detail: { open: false } }));
    }
  }, [isOpen, triggerRef]);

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

  const whatsappDigits = (storeConfig.whatsapp || STORE.whatsapp).replace(/\D/g, "");
  const phoneDisplay = storeConfig.telefono || STORE.phoneDisplay;
  const hoursLines = formatHoursLines(storeConfig.horarios);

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
        {/* Cabecera: Logo + Cerrar (48x48) */}
        <div className="px-4 h-16 border-b border-slate-200 flex items-center justify-between shrink-0 bg-white">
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
              Por mayor
            </Link>
            <Link
              href="/#nuestra-tienda"
              onClick={handleNuestraTienda}
              className="min-h-[48px] px-4 flex items-center text-sm font-medium text-brand-blue hover:bg-slate-50 hover:text-brand-cyan transition-colors"
            >
              Nuestra tienda
            </Link>
          </div>

          {/* 3. Cuenta */}
          <div className="py-2">
            <div className="px-4 py-2 text-xs font-semibold text-slate-500">
              {isAuthenticated ? `Hola, ${firstName}` : "Cuenta"}
            </div>
            {!isAuthenticated ? (
              <Link
                href="/login"
                onClick={onClose}
                className="min-h-[48px] px-4 flex items-center gap-3 text-sm font-semibold text-brand-cyan hover:bg-slate-50 transition-colors"
              >
                <LogIn className="w-4 h-4 shrink-0" />
                <span>Ingresar</span>
              </Link>
            ) : (
              <>
                <Link
                  href="/cuenta"
                  onClick={onClose}
                  className="min-h-[48px] px-4 flex items-center gap-3 text-sm font-medium text-brand-blue hover:bg-slate-50 transition-colors"
                >
                  <User className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>Mi cuenta</span>
                </Link>
                <Link
                  href="/cuenta?tab=pedidos"
                  onClick={onClose}
                  className="min-h-[48px] px-4 flex items-center gap-3 text-sm font-medium text-brand-blue hover:bg-slate-50 transition-colors"
                >
                  <Package className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>Mis pedidos</span>
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    signOut({ callbackUrl: "/" });
                  }}
                  className="w-full min-h-[48px] px-4 flex items-center gap-3 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors text-left cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Salir</span>
                </button>
              </>
            )}
          </div>

          {/* 4. Contacto */}
          <div className="p-4 space-y-2.5 bg-slate-50/70 text-xs text-slate-600">
            <div className="font-semibold text-slate-500">Contacto</div>
            <a
              href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent("Hola, quería consultar por productos de la tienda")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] flex items-center gap-2.5 text-sm font-medium text-brand-blue hover:text-brand-cyan transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#25D366] shrink-0" />
              <span>Escribir por WhatsApp</span>
            </a>
            {phoneDisplay && (
              <a
                href={toSafeTelHref(phoneDisplay)}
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
      </div>
    </div>
  );
}
