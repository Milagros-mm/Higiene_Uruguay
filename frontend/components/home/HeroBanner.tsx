"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { toSafeImageSrc } from "@/frontend/utils/safeUrl";

interface HeroSlideItem {
  id: string;
  imageUrl: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
}

export function HeroBanner() {
  const { storeConfig } = useAdminCatalog();
  const { home } = storeConfig;

  const slides: HeroSlideItem[] = useMemo(() => {
    const primary: HeroSlideItem = {
      id: "hero-main",
      imageUrl: home?.heroFotoUrl || "/banners/hero-1.jpg",
      title: home?.heroTitulo || "Productos de limpieza, desinfección y aromatización",
      subtitle:
        home?.heroTexto || "Para hogares, comercios e instituciones en Concepción del Uruguay.",
      ctaLabel: "Ver catálogo",
      ctaHref: "/catalogo",
    };
    return [primary];
  }, [home]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const activeSlide = slides[currentIndex % slides.length];
  const hasMultiple = slides.length > 1;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  return (
    <section
      aria-label="Portada principal"
      className="relative w-full overflow-hidden bg-[#0f172a]"
    >
      {/* Altura controlada: máx 340px celular, máx 440px escritorio */}
      <div className="relative w-full min-h-[300px] max-h-[340px] sm:min-h-[380px] sm:max-h-[420px] lg:h-[420px] lg:max-h-[440px] flex items-center">
        {/* Foto ubicada a la derecha en escritorio para lucir el cartel completo sin texto ni filtro encima */}
        <div className="absolute inset-0 sm:left-[36%] lg:left-[38%] right-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={toSafeImageSrc(activeSlide.imageUrl, "/banners/hero-1.jpg")}
            alt={storeConfig.nombre || "Higiene Uruguay"}
            className="w-full h-full object-cover object-[center_20%]"
          />
          {/* Fundido suave solo en el borde izquierdo de la foto en escritorio */}
          <div
            aria-hidden="true"
            className="hidden sm:block absolute inset-y-0 left-0 w-28 lg:w-36 bg-gradient-to-r from-[#0f172a] via-[#0f172a]/70 to-transparent"
          />
        </div>

        {/* Filtro en celular para legibilidad */}
        <div aria-hidden="true" className="absolute inset-0 bg-[#0f172a]/62 sm:hidden" />

        {/* Texto a la izquierda sobre azul marino limpio */}
        <div className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
          <div className="max-w-[500px] lg:max-w-[520px] space-y-3 sm:space-y-4">
            <h1 className="font-display font-bold tracking-normal text-2xl sm:text-3xl lg:text-[36px] text-white leading-snug">
              {activeSlide.title}
            </h1>

            {activeSlide.subtitle && (
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                {activeSlide.subtitle}
              </p>
            )}

            <div className="pt-1">
              <Link
                href={activeSlide.ctaHref}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-lg bg-brand-cyan hover:bg-brand-cyan-dark text-white font-semibold text-sm sm:text-base transition-colors shadow-sm"
              >
                <span>{activeSlide.ctaLabel}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Flechas y puntos si hay más de un banner */}
        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Banner anterior"
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 h-11 w-11 rounded-full bg-[#0f172a]/70 hover:bg-[#0f172a]/90 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Banner siguiente"
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 h-11 w-11 rounded-full bg-[#0f172a]/70 hover:bg-[#0f172a]/90 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Ir al banner ${idx + 1}`}
                  className={`h-2.5 rounded-full transition-all cursor-pointer ${
                    idx === currentIndex ? "w-6 bg-brand-cyan" : "w-2.5 bg-white/60 hover:bg-white"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
