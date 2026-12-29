"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingCart, Search, Menu, LayoutDashboard } from "lucide-react";
import { useSession } from "next-auth/react";
import { isAdminRole } from "@/backend/auth/roles";
import { useCart } from "@/frontend/context/CartContext";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { CartMiniPopup } from "@/frontend/components/cart/CartMiniPopup";
import { UserMenuDropdown } from "@/frontend/components/layout/UserMenuDropdown";
import { PromoTopBar } from "@/frontend/components/layout/PromoTopBar";
import { QuickNav } from "@/frontend/components/layout/QuickNav";
import { MobileNavDrawer } from "@/frontend/components/layout/MobileNavDrawer";
import { toSafeImageSrc } from "@/frontend/utils/safeUrl";

const COMPACT_ENTER_SCROLL_Y = 140;
const COMPACT_EXIT_SCROLL_Y = 40;
const MIN_SCROLLABLE_MARGIN_PX = 240;
const SEARCH_PLACEHOLDER = "¿Qué producto estás buscando? (cloro, desengrasante, Spartan...)";

export function Header() {
  const { data: session, status } = useSession();
  const { totalItems, openCart, closeCart, isOpen: isCartOpen, isLoaded } = useCart();
  const { storeConfig } = useAdminCatalog();
  const safeLogoUrl = storeConfig.logoUrl ? toSafeImageSrc(storeConfig.logoUrl, "") : "";
  const sessionRole = (session?.user as { role?: string } | undefined)?.role;
  const isAdmin = status === "authenticated" && isAdminRole(sessionRole);
  const [searchTerm, setSearchTerm] = useState("");
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();

  // Hysteresis + requestAnimationFrame + scrollable-height guard to prevent scroll-jump loops.
  useEffect(() => {
    let rafId: number | null = null;

    const evaluateScroll = () => {
      rafId = null;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (maxScroll < MIN_SCROLLABLE_MARGIN_PX) {
        setIsScrolled(false);
        return;
      }

      const y = window.scrollY;
      setIsScrolled((prev) => {
        if (!prev && y > COMPACT_ENTER_SCROLL_Y) return true;
        if (prev && y < COMPACT_EXIT_SCROLL_Y) return false;
        return prev;
      });
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(evaluateScroll);
    };

    evaluateScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleOpenDrawer = () => {
    if (isCartOpen) closeCart();
    setIsDrawerOpen(true);
  };

  const handleOpenCart = () => {
    if (isDrawerOpen) setIsDrawerOpen(false);
    openCart();
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    if (trimmed) {
      router.push(`/catalogo?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/catalogo");
    }
  };

  return (
    <>
      {/* 1. Franja superior rotativa de altura fija (fuera del sticky para evitar saltos) */}
      <PromoTopBar />

      {/* 2. Encabezado principal fijo con altura estable (nunca cambia de alto en escritorio) */}
      <header
        className={`sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-border transition-shadow will-change-transform ${
          isScrolled ? "shadow-sm" : "shadow-xs"
        }`}
      >
        {/* === ESCRITORIO (>= 1024px): altura fija de 72px === */}
        <div className="hidden lg:block">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-6">
            <div className="flex items-center gap-5 shrink-0">
              {isScrolled && (
                <div className="pr-3 border-r border-slate-200 flex items-center">
                  <button
                    ref={menuButtonRef}
                    type="button"
                    onClick={handleOpenDrawer}
                    aria-label="Abrir menú"
                    aria-expanded={isDrawerOpen}
                    className="h-10 w-10 flex items-center justify-center rounded-xl text-brand-blue hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <Menu className="h-5 w-5" />
                  </button>
                </div>
              )}

              <Link
                href="/"
                className="flex items-center shrink-0 group py-0.5"
                aria-label="Inicio"
              >
                {safeLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={safeLogoUrl}
                    alt={storeConfig.nombre || "Higiene Uruguay"}
                    className="h-11 w-auto max-w-[190px] object-contain transition-transform duration-200 group-hover:scale-105"
                  />
                ) : (
                  <span className="font-display font-bold text-lg text-brand-blue">
                    {storeConfig.nombre || "Higiene Uruguay"}
                  </span>
                )}
              </Link>
            </div>

            <div className="flex-1 max-w-2xl mx-auto">
              <form onSubmit={handleSearch} className="relative w-full">
                <div className="relative flex items-center">
                  <Search className="absolute left-4 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={SEARCH_PLACEHOLDER}
                    className="w-full h-11 pl-11 pr-28 rounded-full border-2 border-slate-200 bg-slate-50 text-brand-slate text-sm placeholder:text-muted-foreground focus:bg-white focus:border-brand-cyan focus:outline-none focus:ring-2 focus:ring-brand-cyan/20 transition-all shadow-xs"
                  />
                  <button
                    type="submit"
                    className="absolute right-1.5 top-1.5 bottom-1.5 px-4 bg-brand-cyan hover:bg-brand-cyan-dark text-white rounded-full text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Buscar
                  </button>
                </div>
              </form>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {isAdmin && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                >
                  <LayoutDashboard className="h-3.5 w-3.5 text-brand-cyan" />
                  <span>Panel admin</span>
                </Link>
              )}
              <UserMenuDropdown />
              <div className="relative">
                <button
                  type="button"
                  onClick={handleOpenCart}
                  className="relative p-2.5 rounded-xl text-brand-blue hover:bg-slate-100 transition-colors flex items-center justify-center cursor-pointer"
                  aria-label="Carrito de compra"
                >
                  <ShoppingCart className="h-6 w-6" />
                  {isLoaded && totalItems > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 px-1 items-center justify-center rounded-full bg-brand-cyan text-[11px] font-bold text-white shadow-sm ring-2 ring-white">
                      {totalItems}
                    </span>
                  )}
                </button>
                <CartMiniPopup />
              </div>
            </div>
          </div>
        </div>

        {/* === CELULAR Y TABLET (< 1024px): barra fija compacta sin cambio de altura === */}
        <div className="lg:hidden">
          <div className="px-3 h-[58px] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 min-w-0">
              <button
                ref={menuButtonRef}
                type="button"
                onClick={handleOpenDrawer}
                aria-label="Abrir menú"
                aria-expanded={isDrawerOpen}
                className="h-11 w-11 -ml-1 flex items-center justify-center rounded-xl text-brand-blue hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>

              <Link href="/" className="flex items-center min-w-0">
                {safeLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={safeLogoUrl}
                    alt={storeConfig.nombre || "Higiene Uruguay"}
                    className="h-8 sm:h-9 w-auto max-w-[140px] sm:max-w-[170px] object-contain"
                  />
                ) : (
                  <span className="font-display font-bold text-base text-brand-blue truncate">
                    {storeConfig.nombre || "Higiene Uruguay"}
                  </span>
                )}
              </Link>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <UserMenuDropdown />
              <div className="relative">
                <button
                  type="button"
                  onClick={handleOpenCart}
                  className="relative h-11 w-11 flex items-center justify-center rounded-xl text-brand-blue hover:bg-slate-100 transition-colors cursor-pointer"
                  aria-label="Carrito de compra"
                >
                  <ShoppingCart className="h-5 w-5" />
                  {isLoaded && totalItems > 0 && (
                    <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-brand-cyan text-[10px] font-bold text-white ring-2 ring-white">
                      {totalItems}
                    </span>
                  )}
                </button>
                <CartMiniPopup />
              </div>
            </div>
          </div>

          {/* Buscador móvil fijo dentro del encabezado sticky al hacer scroll */}
          <div className="px-3 pb-2 pt-0.5">
            <form onSubmit={handleSearch} className="relative w-full">
              <div className="relative flex items-center">
                <Search className="absolute left-3.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder={SEARCH_PLACEHOLDER}
                  className="w-full h-9 pl-10 pr-24 rounded-full border border-slate-200 bg-slate-50 text-brand-slate text-sm placeholder:text-muted-foreground focus:bg-white focus:border-brand-cyan focus:outline-none focus:ring-2 focus:ring-brand-cyan/20 transition-all"
                />
                <button
                  type="submit"
                  className="absolute right-1 top-1 bottom-1 px-3.5 bg-brand-cyan hover:bg-brand-cyan-dark text-white rounded-full text-xs font-semibold transition-colors cursor-pointer"
                >
                  Buscar
                </button>
              </div>
            </form>
          </div>
        </div>
      </header>

      {/* 3. Barra de categorías (escritorio) fuera del sticky para eliminar reflujos */}
      <div className="hidden lg:block bg-white border-b border-border">
        <Suspense fallback={<div className="h-11 bg-white" />}>
          <QuickNav />
        </Suspense>
      </div>

      {/* Menú lateral izquierdo */}
      <MobileNavDrawer
        isOpen={isDrawerOpen && !isCartOpen}
        onClose={() => setIsDrawerOpen(false)}
        triggerRef={menuButtonRef}
      />
    </>
  );
}
