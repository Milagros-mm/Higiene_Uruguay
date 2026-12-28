"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { LayoutGrid, Award, Store, ChevronDown, ShoppingBag, Tags, Percent, X } from "lucide-react";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { getVisibleBrands, getVisibleCategoriesWithProducts } from "@/frontend/services/storeData";
import { toSafeIdSegment } from "@/frontend/utils/safeUrl";

type OpenMenu = null | "categorias" | "marcas";

export function QuickNav() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { rubros, subrubros, marcas, productos } = useAdminCatalog();

  const isOffersActive = pathname === "/catalogo" && searchParams.get("ofertas") === "true";
  const hasCategoryParam = Boolean(searchParams.get("rubro") || searchParams.get("categoria"));
  const hasBrandParam = Boolean(searchParams.get("marca") || searchParams.get("marcas"));
  const isCategoriesActive =
    pathname.startsWith("/categoria") || (pathname === "/catalogo" && hasCategoryParam);
  const isBrandsActive = pathname === "/marcas" || (pathname === "/catalogo" && hasBrandParam);
  const isCatalogActive =
    (pathname === "/catalogo" || pathname === "/productos") &&
    !isOffersActive &&
    !hasCategoryParam &&
    !hasBrandParam;
  const isWholesaleActive = pathname === "/mayoristas";
  const isStoreSectionActive = pathname === "/sobre-nosotros" || pathname === "/contacto";

  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const navRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const catBtnRef = useRef<HTMLButtonElement>(null);
  const brandBtnRef = useRef<HTMLButtonElement>(null);

  // Misma fuente que el menú lateral: solo rubros visibles con productos visibles, orden alfabético, sin cantidades ni "Otros"
  const categoriesWithSubs = useMemo(
    () => getVisibleCategoriesWithProducts(rubros, subrubros, productos).filter((c) => !c.isOther),
    [rubros, subrubros, productos],
  );

  const visibleBrands = useMemo(() => getVisibleBrands(marcas, productos), [marcas, productos]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent | TouchEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        const prev = openMenu;
        setOpenMenu(null);
        if (prev === "categorias") catBtnRef.current?.focus();
        if (prev === "marcas") brandBtnRef.current?.focus();
      }
    }
    if (openMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  // Navegación con flechas dentro del mega-menú
  const handlePanelKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!panelRef.current) return;
    if (
      e.key !== "ArrowDown" &&
      e.key !== "ArrowUp" &&
      e.key !== "ArrowRight" &&
      e.key !== "ArrowLeft"
    ) {
      return;
    }
    const links = Array.from(panelRef.current.querySelectorAll<HTMLAnchorElement>("a[href]"));
    if (links.length === 0) return;
    const currentIndex = links.indexOf(document.activeElement as HTMLAnchorElement);
    e.preventDefault();
    if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      const next = currentIndex < 0 ? 0 : (currentIndex + 1) % links.length;
      links[next].focus();
    } else {
      const prev = currentIndex <= 0 ? links.length - 1 : currentIndex - 1;
      links[prev].focus();
    }
  };

  const handleNuestraTienda = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setOpenMenu(null);
    if (pathname === "/") {
      const target = document.getElementById("nuestra-tienda");
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: "smooth" });
        window.history.pushState(null, "", "/#nuestra-tienda");
        return;
      }
    }
    e.preventDefault();
    router.push("/#nuestra-tienda");
  };

  return (
    <nav
      ref={navRef}
      aria-label="Navegación principal"
      className="w-full bg-white/95 backdrop-blur-md relative z-30"
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-center gap-4 py-2">
          {/* Categorías (desplegable en columnas, accesible por teclado) */}
          <button
            ref={catBtnRef}
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === "categorias" ? null : "categorias"))}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" && openMenu !== "categorias") {
                e.preventDefault();
                setOpenMenu("categorias");
              }
            }}
            className={`relative inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 group shrink-0 cursor-pointer ${
              openMenu === "categorias"
                ? "text-brand-cyan bg-cyan-50/70"
                : isCategoriesActive
                  ? "bg-[#0f172a] text-white"
                  : "text-brand-slate hover:text-brand-cyan hover:bg-cyan-50/50"
            }`}
            aria-expanded={openMenu === "categorias"}
            aria-haspopup="true"
            aria-current={isCategoriesActive ? "page" : undefined}
          >
            <LayoutGrid
              className={`h-4 w-4 shrink-0 ${
                isCategoriesActive && openMenu !== "categorias"
                  ? "text-cyan-300"
                  : "text-brand-cyan"
              }`}
            />
            <span>Categorías</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                openMenu === "categorias"
                  ? "rotate-180 text-brand-cyan"
                  : isCategoriesActive
                    ? "text-slate-300"
                    : "text-slate-400 group-hover:text-brand-cyan"
              }`}
            />
          </button>

          {/* Marcas */}
          <button
            ref={brandBtnRef}
            type="button"
            onClick={() => setOpenMenu((prev) => (prev === "marcas" ? null : "marcas"))}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown" && openMenu !== "marcas") {
                e.preventDefault();
                setOpenMenu("marcas");
              }
            }}
            className={`relative inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 group shrink-0 cursor-pointer ${
              openMenu === "marcas"
                ? "text-brand-cyan bg-cyan-50/70"
                : isBrandsActive
                  ? "bg-[#0f172a] text-white"
                  : "text-brand-slate hover:text-brand-cyan hover:bg-cyan-50/50"
            }`}
            aria-expanded={openMenu === "marcas"}
            aria-haspopup="true"
            aria-current={isBrandsActive ? "page" : undefined}
          >
            <Award
              className={`h-4 w-4 shrink-0 ${
                isBrandsActive && openMenu !== "marcas" ? "text-cyan-300" : "text-brand-cyan"
              }`}
            />
            <span>Marcas</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                openMenu === "marcas"
                  ? "rotate-180 text-brand-cyan"
                  : isBrandsActive
                    ? "text-slate-300"
                    : "text-slate-400 group-hover:text-brand-cyan"
              }`}
            />
          </button>

          <Link
            href="/catalogo"
            onClick={() => setOpenMenu(null)}
            aria-current={isCatalogActive ? "page" : undefined}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 ${
              isCatalogActive
                ? "bg-[#0f172a] text-white"
                : "text-brand-slate hover:text-brand-cyan hover:bg-cyan-50/50"
            }`}
          >
            <ShoppingBag
              className={`h-4 w-4 shrink-0 ${isCatalogActive ? "text-cyan-300" : "text-brand-cyan"}`}
            />
            <span>Catálogo</span>
          </Link>

          <Link
            href="/catalogo?ofertas=true"
            onClick={() => setOpenMenu(null)}
            aria-current={isOffersActive ? "page" : undefined}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 ${
              isOffersActive
                ? "bg-[#0f172a] text-white border border-[#0f172a]"
                : "text-brand-cyan bg-cyan-50/80 border border-cyan-200/80 hover:bg-cyan-100/70"
            }`}
          >
            <Percent
              className={`h-4 w-4 shrink-0 ${isOffersActive ? "text-cyan-300" : "text-brand-cyan"}`}
            />
            <span>Ofertas</span>
          </Link>

          <Link
            href="/mayoristas"
            onClick={() => setOpenMenu(null)}
            aria-current={isWholesaleActive ? "page" : undefined}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 ${
              isWholesaleActive
                ? "bg-[#0f172a] text-white"
                : "text-brand-slate hover:text-brand-cyan hover:bg-cyan-50/50"
            }`}
          >
            <Tags
              className={`h-4 w-4 shrink-0 ${isWholesaleActive ? "text-cyan-300" : "text-brand-cyan"}`}
            />
            <span>Cotización mayorista</span>
          </Link>

          <Link
            href="/#nuestra-tienda"
            onClick={handleNuestraTienda}
            aria-current={isStoreSectionActive ? "page" : undefined}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all shrink-0 ${
              isStoreSectionActive
                ? "bg-[#0f172a] text-white"
                : "text-brand-slate hover:text-brand-cyan hover:bg-cyan-50/50"
            }`}
          >
            <Store
              className={`h-4 w-4 shrink-0 ${isStoreSectionActive ? "text-cyan-300" : "text-brand-cyan"}`}
            />
            <span>Nuestra Tienda</span>
          </Link>
        </div>
      </div>

      {/* MEGA-MENÚ EN COLUMNAS: CATEGORÍAS */}
      {openMenu === "categorias" && (
        <div
          ref={panelRef}
          onKeyDown={handlePanelKeyDown}
          className="absolute left-0 right-0 top-full bg-white border-t border-slate-200 shadow-xl z-40"
        >
          <div className="container mx-auto max-w-7xl px-6 py-7 relative">
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                catBtnRef.current?.focus();
              }}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Cerrar menú de categorías"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-8 gap-y-6 pr-8">
              {categoriesWithSubs.map((cat) => (
                <div key={cat.id} className="space-y-2">
                  <Link
                    href={`/catalogo?rubro=${toSafeIdSegment(cat.slug)}`}
                    onClick={() => setOpenMenu(null)}
                    className="block text-sm font-bold text-brand-blue hover:text-brand-cyan transition-colors"
                  >
                    {cat.name}
                  </Link>

                  {cat.subcategories.length > 0 && (
                    <ul className="space-y-1.5">
                      {cat.subcategories.map((sub) => (
                        <li key={sub.id}>
                          <Link
                            href={`/catalogo?rubro=${toSafeIdSegment(cat.slug)}&subrubro=${toSafeIdSegment(sub.slug)}`}
                            onClick={() => setOpenMenu(null)}
                            className="block text-sm text-slate-600 hover:text-brand-cyan transition-colors"
                          >
                            {sub.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100">
              <Link
                href="/catalogo"
                onClick={() => setOpenMenu(null)}
                className="text-xs font-semibold text-brand-cyan hover:underline"
              >
                Ver todo el catálogo
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* MEGA-MENÚ EN COLUMNAS: MARCAS */}
      {openMenu === "marcas" && (
        <div
          ref={panelRef}
          onKeyDown={handlePanelKeyDown}
          className="absolute left-0 right-0 top-full bg-white border-t border-slate-200 shadow-xl z-40"
        >
          <div className="container mx-auto max-w-7xl px-6 py-7 relative">
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                brandBtnRef.current?.focus();
              }}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Cerrar menú de marcas"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-x-8 gap-y-3 pr-8">
              {visibleBrands.map((brand) => (
                <Link
                  key={toSafeIdSegment(brand.id)}
                  href={`/catalogo?marca=${toSafeIdSegment(brand.slug)}`}
                  onClick={() => setOpenMenu(null)}
                  className="py-1.5 text-sm font-medium text-slate-700 hover:text-brand-cyan transition-colors"
                >
                  {brand.name}
                </Link>
              ))}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100">
              <Link
                href="/marcas"
                onClick={() => setOpenMenu(null)}
                className="text-xs font-semibold text-brand-cyan hover:underline"
              >
                Ver todas las marcas
              </Link>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}
