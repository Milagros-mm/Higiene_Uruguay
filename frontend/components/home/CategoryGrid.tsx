"use client";

import React, { useMemo, useRef } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Waves,
  Building2,
  Wrench,
  Package,
  Layers,
} from "lucide-react";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { compareSpanish } from "@/frontend/services/storeData";

function getCategoryIcon(slug: string) {
  const s = slug.toLowerCase();
  if (s.includes("piscina")) return Waves;
  if (s.includes("desinfe")) return ShieldCheck;
  if (s.includes("instituc") || s.includes("papel")) return Building2;
  if (s.includes("accesor")) return Wrench;
  if (s.includes("limpieza") || s.includes("hogar") || s.includes("quimic")) return Sparkles;
  if (s === "otros") return Layers;
  return Package;
}

interface CategoryGridProps {
  initialCategories?: { id: string; name: string; slug: string }[];
}

export function CategoryGrid({ initialCategories }: CategoryGridProps) {
  const { rubros } = useAdminCatalog();
  const scrollRef = useRef<HTMLDivElement>(null);

  const categories = useMemo(() => {
    if (rubros.length === 0 && initialCategories) {
      return initialCategories;
    }
    return rubros
      .filter((r) => r.activo)
      .sort((a, b) => compareSpanish(a.nombre, b.nombre))
      .map((r) => ({ id: r.id, name: r.nombre, slug: r.slug }));
  }, [rubros, initialCategories]);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 260;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  if (categories.length === 0) return null;

  return (
    <section
      id="categorias"
      className="scroll-mt-24 py-12 sm:py-16 bg-slate-50 border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-7">
          <SectionTitle
            title="Nuestras Categorías"
            subtitle="Encontrá productos específicos organizados para tu sector o necesidad."
            className="mb-0"
          />

          <Link
            href="/catalogo"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-cyan hover:underline self-start sm:self-auto shrink-0"
          >
            <span>Ver catálogo</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Carrusel Horizontal Original con Flechas Laterales */}
        <div className="relative group/carousel">
          <button
            type="button"
            onClick={() => scroll("left")}
            aria-label="Desplazar categorías a la izquierda"
            className="absolute -left-2 md:-left-4 top-1/2 -translate-y-1/2 z-10 p-1.5 rounded-full border border-slate-200 bg-white/90 hover:bg-white text-brand-slate hover:text-brand-cyan shadow-sm hover:shadow transition-all duration-200 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={scrollRef}
            className="flex items-start justify-start sm:justify-center gap-6 sm:gap-8 md:gap-10 overflow-x-auto py-2 px-6 snap-x snap-mandatory no-scrollbar"
          >
            {categories.map((category) => {
              const Icon = getCategoryIcon(category.slug);
              return (
                <div key={category.id} className="snap-start shrink-0">
                  <Link
                    href={`/catalogo?rubro=${encodeURIComponent(category.slug)}`}
                    className="group flex flex-col items-center justify-center text-center p-2"
                  >
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[2rem] bg-white border border-slate-200 group-hover:border-brand-cyan group-hover:shadow-lg flex items-center justify-center transition-all duration-300 group-hover:scale-[1.03] shadow-sm">
                      <div className="w-14 h-14 rounded-full bg-gradient-to-br from-cyan-50 to-blue-50 group-hover:from-cyan-100 group-hover:to-blue-100 flex items-center justify-center text-brand-blue group-hover:text-brand-cyan transition-all duration-300">
                        <Icon className="w-6 h-6 transition-transform group-hover:scale-110" />
                      </div>
                    </div>

                    <span className="mt-2.5 font-display font-semibold text-xs sm:text-sm text-brand-slate group-hover:text-brand-cyan transition-colors line-clamp-2 max-w-[125px] leading-snug">
                      {category.name}
                    </span>
                  </Link>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => scroll("right")}
            aria-label="Desplazar categorías a la derecha"
            className="absolute -right-2 md:-right-4 top-1/2 -translate-y-1/2 z-10 p-1.5 rounded-full border border-slate-200 bg-white/90 hover:bg-white text-brand-slate hover:text-brand-cyan shadow-sm hover:shadow transition-all duration-200 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
