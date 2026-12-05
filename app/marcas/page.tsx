"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { getVisibleBrands } from "@/frontend/services/storeData";
import { toSafeIdSegment, toSafeImageSrc } from "@/frontend/utils/safeUrl";

export default function MarcasPage() {
  const { marcas, productos } = useAdminCatalog();
  const visibleBrands = useMemo(() => getVisibleBrands(marcas, productos), [marcas, productos]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 container mx-auto max-w-7xl px-4 py-8 sm:py-12">
        <Breadcrumbs
          items={[{ label: "Inicio", href: "/" }, { label: "Marcas" }]}
          className="mb-6"
        />
        <div className="mb-8">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0f172a]">Marcas</h1>
          <p className="text-sm text-slate-600 mt-1">
            Elegí una marca para ver todos sus productos disponibles en el catálogo.
          </p>
        </div>

        {visibleBrands.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {visibleBrands.map((brand) => (
              <Link
                key={toSafeIdSegment(brand.id)}
                href={`/catalogo?marca=${toSafeIdSegment(brand.slug)}`}
                className="group bg-white border border-slate-200 hover:border-[#06b6d4] rounded-lg p-6 flex flex-col items-center justify-center min-h-[116px] text-center shadow-xs hover:shadow-sm transition-all"
              >
                {brand.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={toSafeImageSrc(brand.logoUrl)}
                    alt={brand.name}
                    className="max-h-12 max-w-full object-contain mb-2"
                  />
                ) : null}
                <span className="text-sm font-semibold text-[#0f172a] group-hover:text-[#0891b2] transition-colors">
                  {brand.name}
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
            <p className="text-sm font-medium text-slate-900">Todavía no hay marcas cargadas.</p>
            <Link
              href="/catalogo"
              className="inline-block mt-4 px-4 py-2 rounded-md bg-[#0f172a] text-white text-sm font-medium"
            >
              Ver todo el catálogo
            </Link>
          </div>
        )}
      </main>

      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
