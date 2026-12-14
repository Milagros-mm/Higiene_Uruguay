"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { ProductCard } from "@/components/product/ProductCard";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { useCart } from "@/frontend/context/CartContext";
import {
  DATA_SOURCE,
  isProductVisibleInStore,
  mapAdminProductToStoreProduct,
} from "@/frontend/services/storeData";
import { adaptBackendProduct, FrontendProduct } from "@/frontend/adapters/productAdapter";
import type { BackendCatalogResponse } from "@/backend/types/catalog";

const MAX_FEATURED_ON_HOME = 8;
const FEATURED_FETCH_TIMEOUT_MS = 5000;

export function FeaturedProducts() {
  const { productos, rubros, subrubros, marcas, descuentos, storeConfig } = useAdminCatalog();
  const { promoConfig } = useCart();
  const [apiFeatured, setApiFeatured] = useState<FrontendProduct[] | null>(null);

  // In production ("api") mode, load featured products directly from PostgreSQL catalog
  // so Home, Catalog, Product Detail, and Cart share the exact same prices and discounts.
  useEffect(() => {
    if (DATA_SOURCE !== "api") return;
    let cancelled = false;

    const loadApiFeatured = async () => {
      try {
        const res = await fetch(`/api/catalog?limit=${MAX_FEATURED_ON_HOME}`, {
          signal: AbortSignal.timeout(FEATURED_FETCH_TIMEOUT_MS),
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as BackendCatalogResponse;
        if (!cancelled && Array.isArray(data.productos)) {
          setApiFeatured(data.productos.slice(0, MAX_FEATURED_ON_HOME).map(adaptBackendProduct));
        }
      } catch (error) {
        console.warn("No se pudieron cargar productos destacados desde la API:", error);
      }
    };

    void loadApiFeatured();
    return () => {
      cancelled = true;
    };
  }, []);

  const mockFeaturedProducts = useMemo(() => {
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
      )
      .filter((p) => p.isFeatured)
      .slice(0, MAX_FEATURED_ON_HOME);
  }, [productos, rubros, subrubros, marcas, descuentos, storeConfig, promoConfig]);

  const featuredProducts =
    DATA_SOURCE === "api" && apiFeatured !== null ? apiFeatured : mockFeaturedProducts;

  return (
    <section
      id="destacados"
      className="scroll-mt-24 py-12 sm:py-16 bg-white border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <SectionTitle
            title="Productos destacados"
            subtitle="Selección esencial para hogares, comercios e instituciones."
            className="mb-0"
          />

          <Link
            href="/catalogo?destacados=true"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-cyan hover:underline self-start sm:self-auto shrink-0"
          >
            <span>Ver todos</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {featuredProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {featuredProducts.map((product) => (
              <div key={product.id} className="h-full">
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-10 text-center">
            <p className="text-sm text-slate-600">
              Todavía no hay productos destacados disponibles.
            </p>
            <Link
              href="/catalogo"
              className="inline-flex items-center gap-2 mt-4 min-h-[44px] px-5 py-2.5 rounded-lg bg-brand-cyan hover:bg-brand-cyan-dark text-white text-sm font-semibold transition-colors"
            >
              <span>Ver catálogo</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
