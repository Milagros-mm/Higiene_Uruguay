"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Filter,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Package,
  X,
  RotateCcw,
  Loader2,
  Tags,
  ArrowRight,
} from "lucide-react";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { useCart } from "@/frontend/context/CartContext";
import {
  CatalogSortOption,
  filterAndSortStoreProducts,
  getVisibleCategoriesWithProducts,
  isProductVisibleInStore,
  mapAdminProductToStoreProduct,
} from "@/frontend/services/storeData";
import { ProductCard } from "@/components/product/ProductCard";
import { Breadcrumbs, BreadcrumbItem } from "@/frontend/components/ui/Breadcrumbs";
import { PriceRangeFilter } from "./PriceRangeFilter";
import { money } from "@/frontend/utils/store";
import { readStoredWholesaleList, WHOLESALE_LIST_UPDATED_EVENT } from "@/frontend/utils/wholesale";

interface CatalogLayoutProps {
  initialCategorySlug?: string;
  initialSubcategorySlug?: string;
}

const ITEMS_PER_PAGE = 12;
const COLLAPSED_LIST_LIMIT = 7;

const SORT_OPTIONS: Array<{ value: CatalogSortOption; label: string }> = [
  { value: "destacados", label: "Destacados" },
  { value: "precio_asc", label: "Precio: menor a mayor" },
  { value: "precio_desc", label: "Precio: mayor a menor" },
  { value: "nombre_asc", label: "A - Z" },
  { value: "nombre_desc", label: "Z - A" },
  { value: "mas_nuevo", label: "Más nuevos" },
];

export function CatalogLayout({ initialCategorySlug, initialSubcategorySlug }: CatalogLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { productos, rubros, subrubros, marcas, descuentos, storeConfig, isHydrated } =
    useAdminCatalog();
  const { promoConfig } = useCart();

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Acordeones colapsables de filtros (B.2)
  const [openCategories, setOpenCategories] = useState(true);
  const [openBrands, setOpenBrands] = useState(true);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [showAllBrands, setShowAllBrands] = useState(false);

  // Lectura de filtros desde la URL
  const categoryParam =
    searchParams.get("rubro") || searchParams.get("categoria") || initialCategorySlug || "";
  const subcategoryParam =
    searchParams.get("subrubro") ||
    searchParams.get("subcategoria") ||
    initialSubcategorySlug ||
    "";
  const marcaRaw = searchParams.get("marca") || searchParams.get("marcas") || "";
  const selectedBrands = useMemo(
    () =>
      marcaRaw
        ? marcaRaw
            .split(",")
            .map((m) => m.trim())
            .filter(Boolean)
        : [],
    [marcaRaw],
  );
  const precioMinParam = searchParams.get("precio_min")
    ? Number(searchParams.get("precio_min"))
    : undefined;
  const precioMaxParam = searchParams.get("precio_max")
    ? Number(searchParams.get("precio_max"))
    : undefined;
  const qParam = searchParams.get("q") || "";
  const destacadosParam = searchParams.get("destacados") === "true";
  const ofertasParam = searchParams.get("ofertas") === "true";
  const isWholesaleMode = searchParams.get("modo") === "mayorista";
  const [wholesaleCount, setWholesaleCount] = useState(0);

  useEffect(() => {
    if (!isWholesaleMode) return;
    const syncCount = () => {
      const items = readStoredWholesaleList();
      setWholesaleCount(items.reduce((sum, item) => sum + item.quantity, 0));
    };
    syncCount();
    window.addEventListener(WHOLESALE_LIST_UPDATED_EVENT, syncCount);
    window.addEventListener("storage", syncCount);
    return () => {
      window.removeEventListener(WHOLESALE_LIST_UPDATED_EVENT, syncCount);
      window.removeEventListener("storage", syncCount);
    };
  }, [isWholesaleMode]);
  const ordenRaw = (searchParams.get("orden") || "destacados") as CatalogSortOption;
  const ordenParam: CatalogSortOption = SORT_OPTIONS.some((o) => o.value === ordenRaw)
    ? ordenRaw
    : "destacados";
  const paginaParam = Math.max(1, Number(searchParams.get("pagina")) || 1);

  const allStoreProducts = useMemo(() => {
    return productos
      .filter(isProductVisibleInStore)
      .map((p) =>
        mapAdminProductToStoreProduct(
          p,
          rubros,
          subrubros,
          marcas,
          descuentos,
          storeConfig,
          promoConfig,
        ),
      );
  }, [productos, rubros, subrubros, marcas, descuentos, storeConfig, promoConfig]);

  const hasAnyOffer = useMemo(
    () => allStoreProducts.some((p) => Boolean(p.discountPercentage && p.discountPercentage > 0)),
    [allStoreProducts],
  );

  const categories = useMemo(
    () => getVisibleCategoriesWithProducts(rubros, subrubros, productos),
    [rubros, subrubros, productos],
  );

  const result = useMemo(
    () =>
      filterAndSortStoreProducts(allStoreProducts, {
        rubro: categoryParam || undefined,
        subrubro: subcategoryParam || undefined,
        marcas: selectedBrands,
        precioMin: precioMinParam,
        precioMax: precioMaxParam,
        q: qParam || undefined,
        destacados: destacadosParam,
        soloOfertas: ofertasParam,
        orden: ordenParam,
        pagina: paginaParam,
        limite: ITEMS_PER_PAGE,
      }),
    [
      allStoreProducts,
      categoryParam,
      subcategoryParam,
      selectedBrands,
      precioMinParam,
      precioMaxParam,
      qParam,
      destacadosParam,
      ofertasParam,
      ordenParam,
      paginaParam,
    ],
  );

  const updateUrlParams = (updates: Record<string, string | undefined>, resetPage = true) => {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("categoria");
    params.delete("subcategoria");
    params.delete("marcas");

    Object.entries(updates).forEach(([key, value]) => {
      if (!value) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });

    if (resetPage) {
      params.delete("pagina");
    }

    const baseRoute = pathname.startsWith("/categoria") ? "/catalogo" : pathname;
    const qs = params.toString();
    router.push(qs ? `${baseRoute}?${qs}` : baseRoute, { scroll: false });
  };

  const handleToggleBrand = (brandName: string) => {
    const exists = selectedBrands.some((b) => b.toLowerCase() === brandName.toLowerCase());
    const next = exists
      ? selectedBrands.filter((b) => b.toLowerCase() !== brandName.toLowerCase())
      : [...selectedBrands, brandName];
    updateUrlParams({ marca: next.length > 0 ? next.join(",") : undefined });
  };

  const handleClearAll = () => {
    router.push(isWholesaleMode ? "/catalogo?modo=mayorista" : "/catalogo", { scroll: false });
  };

  const activeCategoryObj = categories.find(
    (c) => c.slug.toLowerCase() === categoryParam.toLowerCase(),
  );
  const activeSubcategoryObj = activeCategoryObj?.subcategories.find(
    (s) => s.slug.toLowerCase() === subcategoryParam.toLowerCase(),
  );

  const breadcrumbItems: BreadcrumbItem[] = [{ label: "Inicio", href: "/" }];
  if (destacadosParam) {
    breadcrumbItems.push({ label: "Catálogo", href: "/catalogo" });
    breadcrumbItems.push({ label: "Destacados" });
  } else if (ofertasParam) {
    breadcrumbItems.push({ label: "Catálogo", href: "/catalogo" });
    breadcrumbItems.push({ label: "Ofertas" });
  } else if (activeCategoryObj) {
    breadcrumbItems.push({ label: "Catálogo", href: "/catalogo" });
    if (activeSubcategoryObj) {
      breadcrumbItems.push({
        label: activeCategoryObj.name,
        href: `/catalogo?rubro=${encodeURIComponent(activeCategoryObj.slug)}`,
      });
      breadcrumbItems.push({ label: activeSubcategoryObj.name });
    } else {
      breadcrumbItems.push({ label: activeCategoryObj.name });
    }
  } else {
    breadcrumbItems.push({ label: "Catálogo" });
  }

  const hasActiveFilters = Boolean(
    categoryParam ||
    subcategoryParam ||
    selectedBrands.length > 0 ||
    precioMinParam !== undefined ||
    precioMaxParam !== undefined ||
    qParam ||
    destacadosParam ||
    ofertasParam,
  );

  const pageTitle = destacadosParam
    ? "Productos destacados"
    : ofertasParam
      ? "Ofertas"
      : activeCategoryObj
        ? activeCategoryObj.name
        : qParam
          ? `Resultados para "${qParam}"`
          : "Catálogo";

  const displayedCategories = showAllCategories
    ? categories
    : categories.slice(0, COLLAPSED_LIST_LIMIT);
  const displayedBrands = showAllBrands
    ? result.availableBrands
    : result.availableBrands.slice(0, COLLAPSED_LIST_LIMIT);

  const filtersContent = (
    <div className="space-y-4">
      {/* Bloque Acordeón 1: Categorías */}
      <div>
        <button
          type="button"
          onClick={() => setOpenCategories((prev) => !prev)}
          aria-expanded={openCategories}
          className="w-full flex items-center justify-between py-1 text-left text-xs font-semibold text-[#0f172a] hover:text-brand-cyan transition-colors cursor-pointer"
        >
          <span>Categorías</span>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform ${
              openCategories ? "rotate-180 text-brand-cyan" : ""
            }`}
          />
        </button>

        {openCategories && (
          <div className="mt-2 space-y-1">
            <button
              type="button"
              onClick={() => {
                updateUrlParams({ rubro: undefined, subrubro: undefined });
                setMobileFiltersOpen(false);
              }}
              className={`w-full text-left px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer ${
                !categoryParam
                  ? "bg-slate-100 text-[#0f172a] font-semibold"
                  : "text-slate-600 hover:bg-slate-50 hover:text-[#0f172a]"
              }`}
            >
              Todas las categorías
            </button>

            {displayedCategories.map((cat) => {
              const isSelected = categoryParam.toLowerCase() === cat.slug.toLowerCase();
              return (
                <div key={cat.id}>
                  <button
                    type="button"
                    onClick={() => {
                      updateUrlParams({ rubro: cat.slug, subrubro: undefined });
                      setMobileFiltersOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-md text-sm transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-cyan-50 text-brand-cyan font-semibold"
                        : "text-slate-600 hover:bg-slate-50 hover:text-[#0f172a]"
                    }`}
                  >
                    {cat.name}
                  </button>

                  {isSelected && cat.subcategories.length > 0 && (
                    <div className="ml-3 pl-2.5 border-l border-slate-200 mt-1 space-y-1">
                      {cat.subcategories.map((sub) => {
                        const isSubSelected =
                          subcategoryParam.toLowerCase() === sub.slug.toLowerCase();
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              updateUrlParams({ rubro: cat.slug, subrubro: sub.slug });
                              setMobileFiltersOpen(false);
                            }}
                            className={`w-full text-left px-2 py-1 rounded text-xs transition-colors cursor-pointer ${
                              isSubSelected
                                ? "text-brand-cyan font-semibold bg-cyan-50/70"
                                : "text-slate-500 hover:text-[#0f172a]"
                            }`}
                          >
                            {sub.name}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {categories.length > COLLAPSED_LIST_LIMIT && (
              <button
                type="button"
                onClick={() => setShowAllCategories((prev) => !prev)}
                className="px-2.5 pt-1 text-xs font-semibold text-brand-cyan hover:underline cursor-pointer"
              >
                {showAllCategories ? "Ver menos" : "Ver más"}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Filtro rápido: Solo ofertas (si hay ofertas vigentes) */}
      {hasAnyOffer && (
        <div className="border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={() =>
              updateUrlParams(
                ofertasParam
                  ? { ofertas: undefined }
                  : { ofertas: "true", rubro: undefined, subrubro: undefined },
              )
            }
            aria-pressed={ofertasParam}
            className="w-full flex items-center justify-between text-sm text-slate-700 cursor-pointer"
          >
            <span className="font-medium">Solo ofertas</span>
            <span
              className={`w-9 h-5 rounded-full transition-colors relative ${
                ofertasParam ? "bg-brand-cyan" : "bg-slate-300"
              }`}
            >
              <span
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                  ofertasParam ? "left-[18px]" : "left-0.5"
                }`}
              />
            </span>
          </button>
        </div>
      )}

      {/* Bloque Acordeón 2: Marcas */}
      {result.availableBrands.length > 0 && (
        <div className="border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={() => setOpenBrands((prev) => !prev)}
            aria-expanded={openBrands}
            className="w-full flex items-center justify-between py-1 text-left text-xs font-semibold text-[#0f172a] hover:text-brand-cyan transition-colors cursor-pointer"
          >
            <span>Marcas</span>
            <ChevronDown
              className={`w-4 h-4 text-slate-400 transition-transform ${
                openBrands ? "rotate-180 text-brand-cyan" : ""
              }`}
            />
          </button>

          {openBrands && (
            <div className="mt-2 space-y-1.5">
              {displayedBrands.map((brand) => {
                const checked = selectedBrands.some((b) => b.toLowerCase() === brand.toLowerCase());
                return (
                  <button
                    key={brand}
                    type="button"
                    onClick={() => handleToggleBrand(brand)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition-colors cursor-pointer ${
                      checked
                        ? "bg-[#0f172a] text-white font-medium"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    <span className="truncate">{brand}</span>
                    {checked && <X className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}

              {result.availableBrands.length > COLLAPSED_LIST_LIMIT && (
                <button
                  type="button"
                  onClick={() => setShowAllBrands((prev) => !prev)}
                  className="px-2.5 pt-1 text-xs font-semibold text-brand-cyan hover:underline cursor-pointer"
                >
                  {showAllBrands ? "Ver menos" : "Ver más"}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Bloque Acordeón 3: Precio */}
      <PriceRangeFilter
        key={`${precioMinParam ?? ""}-${precioMaxParam ?? ""}`}
        minPrice={result.minPrice}
        maxPrice={result.maxPrice}
        initialMin={precioMinParam}
        initialMax={precioMaxParam}
        onApply={(min, max) => {
          updateUrlParams({
            precio_min: min !== undefined ? String(min) : undefined,
            precio_max: max !== undefined ? String(max) : undefined,
          });
          setMobileFiltersOpen(false);
        }}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      <Breadcrumbs items={breadcrumbItems} />

      {isWholesaleMode && (
        <div className="rounded-xl border border-cyan-200 bg-cyan-50/80 px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-sm text-[#0f172a]">
            <Tags className="w-4 h-4 text-[#0891b2] shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-semibold">Modo lista mayorista activo:</span> los productos que
              agregues acá se suman directo a tu lista de cotización (no al carrito minorista).
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/mayoristas"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] text-white text-xs font-semibold transition-colors"
            >
              <span>Volver a mi cotización ({wholesaleCount})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => updateUrlParams({ modo: undefined }, false)}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 cursor-pointer"
            >
              Salir
            </button>
          </div>
        </div>
      )}

      {/* Cabecera del catálogo */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-normal text-[#0f172a]">
            {pageTitle}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            {result.total} {result.total === 1 ? "producto" : "productos"}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-[#0f172a] cursor-pointer"
          >
            <Filter className="w-4 h-4 text-brand-cyan" />
            <span>Filtrar</span>
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="catalog-sort" className="text-xs text-slate-600 hidden sm:inline">
              Ordenar por:
            </label>
            <select
              id="catalog-sort"
              value={ordenParam}
              onChange={(e) => updateUrlParams({ orden: e.target.value })}
              className="min-h-[44px] sm:min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-[#0f172a] focus:outline-none focus:border-brand-cyan"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Chips de filtros activos */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          {categoryParam && (
            <button
              type="button"
              onClick={() => updateUrlParams({ rubro: undefined, subrubro: undefined })}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:border-slate-400 cursor-pointer"
            >
              <span>Categoría: {activeCategoryObj?.name || categoryParam}</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {destacadosParam && (
            <button
              type="button"
              onClick={() => updateUrlParams({ destacados: undefined })}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:border-slate-400 cursor-pointer"
            >
              <span>Destacados</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {ofertasParam && (
            <button
              type="button"
              onClick={() => updateUrlParams({ ofertas: undefined })}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:border-slate-400 cursor-pointer"
            >
              <span>Solo ofertas</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {selectedBrands.map((brand) => {
            const matchedBrand = marcas.find(
              (m) =>
                m.slug.toLowerCase() === brand.toLowerCase() ||
                m.nombre.toLowerCase() === brand.toLowerCase(),
            );
            const brandDisplayName =
              matchedBrand?.nombre ||
              brand
                .split("-")
                .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
                .join(" ");
            return (
              <button
                key={brand}
                type="button"
                onClick={() => handleToggleBrand(brand)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:border-slate-400 cursor-pointer"
              >
                <span>Marca: {brandDisplayName}</span>
                <X className="w-3 h-3" />
              </button>
            );
          })}
          {(precioMinParam !== undefined || precioMaxParam !== undefined) && (
            <button
              type="button"
              onClick={() => updateUrlParams({ precio_min: undefined, precio_max: undefined })}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:border-slate-400 cursor-pointer"
            >
              <span>
                Precio: {precioMinParam !== undefined ? money(precioMinParam) : "$0"} –{" "}
                {precioMaxParam !== undefined ? money(precioMaxParam) : "Sin tope"}
              </span>
              <X className="w-3 h-3" />
            </button>
          )}
          {qParam && (
            <button
              type="button"
              onClick={() => updateUrlParams({ q: undefined })}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:border-slate-400 cursor-pointer"
            >
              <span>Búsqueda: &ldquo;{qParam}&rdquo;</span>
              <X className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-cyan hover:underline ml-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Limpiar</span>
          </button>
        </div>
      )}

      {/* Grilla principal: filtros acordeón + productos (4 escritorio, 3 tablet, 2 celular) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 bg-white border border-slate-200 rounded-xl p-4 sticky top-24">
          {filtersContent}
        </aside>

        <div className="lg:col-span-9 xl:col-span-10 space-y-6">
          {!isHydrated ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-[#06b6d4] mx-auto" />
              <p className="text-sm text-slate-500">Cargando productos del catálogo...</p>
            </div>
          ) : result.items.length > 0 ? (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {result.items.map((product) => (
                  <div key={product.id} className="h-full">
                    <ProductCard product={product} wholesaleMode={isWholesaleMode} />
                  </div>
                ))}
              </div>

              {result.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 pt-4">
                  <button
                    type="button"
                    disabled={result.page <= 1}
                    onClick={() => updateUrlParams({ pagina: String(result.page - 1) }, false)}
                    className="inline-flex items-center gap-1 min-h-[44px] px-3 py-2 rounded-md border border-slate-300 bg-white text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Anterior</span>
                  </button>

                  <span className="px-3 text-sm text-slate-600">
                    Página {result.page} de {result.totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={result.page >= result.totalPages}
                    onClick={() => updateUrlParams({ pagina: String(result.page + 1) }, false)}
                    className="inline-flex items-center gap-1 min-h-[44px] px-3 py-2 rounded-md border border-slate-300 bg-white text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>Siguiente</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-12 text-center space-y-5">
              <Package className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="space-y-1.5">
                <h2 className="text-base font-semibold text-[#0f172a]">
                  {ofertasParam && !hasAnyOffer
                    ? "Por el momento no hay productos en oferta"
                    : "No encontramos productos con esos filtros"}
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  {ofertasParam && !hasAnyOffer
                    ? "Estamos renovando nuestras promociones. Mientras tanto, podés recorrer todo el catálogo disponible."
                    : "Probá limpiando los filtros o explorando alguna de las categorías del catálogo."}
                </p>
              </div>

              {hasActiveFilters && (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm font-medium cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Ver todo el catálogo</span>
                  </button>
                </div>
              )}

              {displayedCategories.filter((c) => !c.isOther).length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-2.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Categorías sugeridas
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    {displayedCategories
                      .filter((c) => !c.isOther)
                      .slice(0, 6)
                      .map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() =>
                            updateUrlParams({
                              rubro: cat.slug,
                              subrubro: undefined,
                              q: undefined,
                              ofertas: undefined,
                            })
                          }
                          className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-cyan-50 hover:text-brand-cyan text-xs font-medium text-slate-700 transition-colors cursor-pointer"
                        >
                          {cat.name}
                        </button>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Panel desplegable de filtros en celular */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileFiltersOpen(false)}
            className="fixed inset-0 bg-slate-950/40"
            aria-hidden="true"
          />
          <div className="relative ml-auto w-[85vw] max-w-xs bg-white h-full overflow-y-auto thin-scrollbar p-5 shadow-xl z-10 flex flex-col">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-[#0f172a]">Filtros</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="h-11 w-11 -mr-2 flex items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Cerrar filtros"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1">{filtersContent}</div>
          </div>
        </div>
      )}
    </div>
  );
}
