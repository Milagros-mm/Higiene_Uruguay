"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { getVisibleBrands } from "@/frontend/services/storeData";
import { toSafeIdSegment, toSafeImageSrc } from "@/frontend/utils/safeUrl";

export function BrandGrid() {
  const { marcas, productos } = useAdminCatalog();
  const visibleBrands = useMemo(() => getVisibleBrands(marcas, productos), [marcas, productos]);

  if (visibleBrands.length === 0) return null;

  const useCarousel = visibleBrands.length > 8;
  const infiniteBrands = useCarousel
    ? [...visibleBrands, ...visibleBrands, ...visibleBrands, ...visibleBrands]
    : visibleBrands;

  return (
    <section
      id="marcas"
      className="scroll-mt-24 py-12 sm:py-16 bg-white border-b border-slate-200 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <SectionTitle
            title="Marcas"
            subtitle="Trabajamos con marcas líderes en higiene y limpieza profesional."
            className="mb-0"
          />

          <Link
            href="/marcas"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-cyan hover:underline self-start sm:self-auto shrink-0"
          >
            <span>Ver todas</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {useCarousel ? (
          /* Carrusel infinito cuando hay muchas marcas */
          <div className="relative flex overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-12 sm:w-24 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none" />
            <div className="absolute right-0 top-0 bottom-0 w-12 sm:w-24 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none" />

            <div className="flex items-center gap-4 sm:gap-6 animate-scroll pause-hover py-2 pl-4 sm:pl-6">
              {infiniteBrands.map((brand, idx) => (
                <Link
                  key={`${toSafeIdSegment(brand.id)}-${idx}`}
                  href={`/catalogo?marca=${toSafeIdSegment(brand.slug)}`}
                  className="group bg-slate-50 hover:bg-white px-5 py-3 rounded-xl border border-slate-200 hover:border-brand-cyan shadow-2xs hover:shadow-sm transition-all duration-200 flex items-center justify-center text-center h-20 min-w-[155px] sm:min-w-[180px] cursor-pointer shrink-0"
                >
                  {brand.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={toSafeImageSrc(brand.logoUrl)}
                      alt={brand.name}
                      className="w-auto max-h-11 max-w-[140px] object-contain"
                    />
                  ) : (
                    <span className="font-display font-semibold text-sm sm:text-base text-[#0f172a] group-hover:text-brand-cyan transition-colors whitespace-nowrap">
                      {brand.name}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        ) : (
          /* Grilla estática limpia cuando hay 8 o menos marcas */
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3 sm:gap-4">
            {visibleBrands.map((brand) => (
              <Link
                key={toSafeIdSegment(brand.id)}
                href={`/catalogo?marca=${toSafeIdSegment(brand.slug)}`}
                className="group bg-slate-50 hover:bg-white px-4 py-3 rounded-xl border border-slate-200 hover:border-brand-cyan shadow-2xs hover:shadow-sm transition-all duration-200 flex items-center justify-center text-center h-20 cursor-pointer"
              >
                {brand.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={toSafeImageSrc(brand.logoUrl)}
                    alt={brand.name}
                    className="w-auto max-h-11 max-w-[130px] object-contain"
                  />
                ) : (
                  <span className="font-display font-semibold text-sm text-[#0f172a] group-hover:text-brand-cyan transition-colors">
                    {brand.name}
                  </span>
                )}
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
