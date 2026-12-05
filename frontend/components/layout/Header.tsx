"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingCart, Search, Menu } from "lucide-react";
import { useCart } from "@/frontend/context/CartContext";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { CartMiniPopup } from "@/frontend/components/cart/CartMiniPopup";
import { UserMenuDropdown } from "@/frontend/components/layout/UserMenuDropdown";
import { PromoTopBar } from "@/frontend/components/layout/PromoTopBar";
import { QuickNav } from "@/frontend/components/layout/QuickNav";
import { MobileNavDrawer } from "@/frontend/components/layout/MobileNavDrawer";
import { toSafeImageSrc } from "@/frontend/utils/safeUrl";

const COMPACT_ENTER_SCROLL_Y = 85;
const COMPACT_EXIT_SCROLL_Y = 30;

export function Header() {
  const { totalItems, openCart, closeCart, isOpen: isCartOpen, isLoaded } = useCart();
  const { storeConfig } = useAdminCatalog();
  const safeLogoUrl = storeConfig.logoUrl ? toSafeImageSrc(storeConfig.logoUrl, "") : "";
  const [searchTerm, setSearchTerm] = useState("");
  const [isCompact, setIsCompact] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const router = useRouter();

  // Histéresis de scroll para que el cambio entre encabezado completo y compacto no parpadee
  useEffect(() => {
    const handleScroll = () => {
      const y = window.scrollY;
      setIsCompact((prev) => {
        if (!prev && y > COMPACT_ENTER_SCROLL_Y) return true;
        if (prev && y < COMPACT_EXIT_SCROLL_Y) return false;
        return prev;
      });
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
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
      {/* 1. Franja superior de aviso (no fija: acompaña el scroll) */}
      <PromoTopBar />

      {/* 2. Encabezado principal fijo */}
      <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md shadow-xs border-b border-border transition-shadow">
        {/* === ESCRITORIO (>= 1024px) === */}
        <div className="hidden lg:block">
          {isCompact ? (
            /* Barra compacta fija de 60px al bajar > 80px */
            <div className="container mx-auto px-4 h-[60px] flex items-center justify-between gap-6">
              <div className="flex items-center gap-3 shrink-0">
                <button
                  ref={menuButtonRef}
                  type="button"
                  onClick={handleOpenDrawer}
                  aria-label="Abrir menú"
                  aria-expanded={isDrawerOpen}
                  className="h-11 w-11 flex items-center justify-center rounded-xl text-brand-blue hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <Menu className="h-5 w-5" />
                </button>

                <Link href="/" className="flex items-center shrink-0" aria-label="Inicio">
                  {safeLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={safeLogoUrl}
                      alt={storeConfig.nombre || "Higiene Uruguay"}
                      className="h-9 w-auto max-w-[140px] object-contain"
                    />
                  ) : (
                    <span className="font-display font-bold text-base text-brand-blue">
                      {storeConfig.nombre || "Higiene Uruguay"}
                    </span>
                  )}
                </Link>
              </div>

              <div className="flex-1 max-w-2xl">
                <form onSubmit={handleSearch} className="relative w-full">
                  <div className="relative flex items-center">
                    <Search className="absolute left-3.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                    <input
                      type="search"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="¿Qué producto estás buscando?"
                      className="w-full h-10 pl-10 pr-24 rounded-full border border-slate-200 bg-slate-50 text-brand-slate text-sm placeholder:text-muted-foreground focus:bg-white focus:border-brand-cyan focus:outline-none focus:ring-2 focus:ring-brand-cyan/20 transition-all"
                    />
                    <button
                      type="submit"
                      className="absolute right-1 top-1 bottom-1 px-4 bg-brand-cyan hover:bg-brand-cyan-dark text-white rounded-full text-xs font-semibold transition-colors cursor-pointer"
                    >
                      Buscar
                    </button>
                  </div>
                </form>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <UserMenuDropdown />
                <div className="relative">
                  <button
                    type="button"
                    onClick={handleOpenCart}
                    className="relative h-11 w-11 rounded-xl text-brand-blue hover:bg-slate-100 transition-colors flex items-center justify-center cursor-pointer"
                    aria-label="Carrito de compra"
                  >
                    <ShoppingCart className="h-5 w-5" />
                    {isLoaded && totalItems > 0 && (
                      <span className="absolute top-1 right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-brand-cyan text-[10px] font-bold text-white ring-2 ring-white">
                        {totalItems}
                      </span>
                    )}
                  </button>
                  <CartMiniPopup />
                </div>
              </div>
            </div>
          ) : (
            /* Encabezado completo de escritorio */
            <>
              <div className="border-b border-border">
                <div className="container mx-auto px-4 h-[76px] flex items-center justify-between gap-8">
                  <Link href="/" className="flex items-center shrink-0 group py-0.5">
                    {safeLogoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={safeLogoUrl}
                        alt={storeConfig.nombre || "Higiene Uruguay"}
                        className="h-13 w-auto max-w-[210px] object-contain transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <span className="font-display font-bold text-lg text-brand-blue">
                        {storeConfig.nombre || "Higiene Uruguay"}
                      </span>
                    )}
                  </Link>

                  <div className="flex-1 max-w-2xl mx-auto">
                    <form onSubmit={handleSearch} className="relative w-full">
                      <div className="relative flex items-center">
                        <Search className="absolute left-4 h-5 w-5 text-muted-foreground pointer-events-none" />
                        <input
                          type="search"
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          placeholder="¿Qué producto estás buscando? (cloro, desengrasante, Spartan...)"
                          className="w-full h-11 pl-12 pr-28 rounded-full border-2 border-slate-200 bg-slate-50 text-brand-slate text-sm placeholder:text-muted-foreground focus:bg-white focus:border-brand-cyan focus:outline-none focus:ring-2 focus:ring-brand-cyan/20 transition-all shadow-xs"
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

              <Suspense fallback={<div className="h-11 bg-white" />}>
                <QuickNav />
              </Suspense>
            </>
          )}
        </div>

        {/* === CELULAR Y TABLET (< 1024px) === */}
        <div className="lg:hidden">
          {isCompact ? (
            /* Al bajar: ☰, buscador, cuenta y carrito en una sola fila compacta */
            <div className="px-3 h-[58px] flex items-center gap-2">
              <button
                ref={menuButtonRef}
                type="button"
                onClick={handleOpenDrawer}
                aria-label="Abrir menú"
                aria-expanded={isDrawerOpen}
                className="h-12 w-12 -ml-1 flex items-center justify-center rounded-xl text-brand-blue hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
              >
                <Menu className="h-5 w-5" />
              </button>

              <form onSubmit={handleSearch} className="flex-1 min-w-0">
                <div className="relative flex items-center">
                  <Search className="absolute left-3 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Buscar productos..."
                    className="w-full h-10 pl-9 pr-3 rounded-full border border-slate-200 bg-slate-50 text-brand-slate text-sm placeholder:text-muted-foreground focus:bg-white focus:border-brand-cyan focus:outline-none"
                  />
                </div>
              </form>

              <UserMenuDropdown />

              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={handleOpenCart}
                  className="relative h-12 w-12 flex items-center justify-center rounded-xl text-brand-blue hover:bg-slate-100 transition-colors cursor-pointer"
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
          ) : (
            /* Sin scroll: fila superior (☰, logo, cuenta, carrito) + buscador visible debajo */
            <div className="px-3 py-2 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 min-w-0">
                  <button
                    ref={menuButtonRef}
                    type="button"
                    onClick={handleOpenDrawer}
                    aria-label="Abrir menú"
                    aria-expanded={isDrawerOpen}
                    className="h-12 w-12 -ml-1 flex items-center justify-center rounded-xl text-brand-blue hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
                  >
                    <Menu className="h-5 w-5" />
                  </button>

                  <Link href="/" className="flex items-center min-w-0">
                    {safeLogoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={safeLogoUrl}
                        alt={storeConfig.nombre || "Higiene Uruguay"}
                        className="h-9 sm:h-10 w-auto max-w-[145px] sm:max-w-[180px] object-contain"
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
                      className="relative h-12 w-12 flex items-center justify-center rounded-xl text-brand-blue hover:bg-slate-100 transition-colors cursor-pointer"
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

              <form onSubmit={handleSearch} className="relative w-full">
                <div className="relative flex items-center">
                  <Search className="absolute left-3.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="¿Qué producto estás buscando?"
                    className="w-full h-11 pl-10 pr-24 rounded-full border border-slate-200 bg-slate-50 text-brand-slate text-sm placeholder:text-muted-foreground focus:bg-white focus:border-brand-cyan focus:outline-none focus:ring-2 focus:ring-brand-cyan/20 transition-all"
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
          )}
        </div>
      </header>

      {/* Menú lateral izquierdo (85% máx 360px, accesible, bloquea scroll, oculta WhatsApp) */}
      <MobileNavDrawer
        isOpen={isDrawerOpen && !isCartOpen}
        onClose={() => setIsDrawerOpen(false)}
        triggerRef={menuButtonRef}
      />
    </>
  );
}
