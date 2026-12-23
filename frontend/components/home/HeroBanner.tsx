"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { toSafeImageSrc } from "@/frontend/utils/safeUrl";

const HERO_ROTATION_INTERVAL_MS = 5000;
const DEFAULT_HERO_IMAGE = "/banners/hero-1.jpg";
const DEFAULT_HERO_TITLE = "Productos de limpieza, desinfección y aromatización";
const DEFAULT_HERO_SUBTITLE = "Para hogares, comercios e instituciones en Concepción del Uruguay.";

interface HeroBannerProps {
  initialTitle?: string;
  initialSubtitle?: string;
  initialImages?: string[];
  initialStoreName?: string;
}

export function HeroBanner({
  initialTitle,
  initialSubtitle,
  initialImages,
  initialStoreName,
}: HeroBannerProps) {
  const { storeConfig, isHydrated } = useAdminCatalog();
  const useInitial = !isHydrated && (initialTitle !== undefined || initialImages !== undefined);

  const title = (useInitial ? initialTitle : storeConfig.home?.heroTitulo) || DEFAULT_HERO_TITLE;
  const subtitle =
    (useInitial ? initialSubtitle : storeConfig.home?.heroTexto) ?? DEFAULT_HERO_SUBTITLE;
  const storeName = (useInitial ? initialStoreName : storeConfig.nombre) || "Higiene Uruguay";

  const homeConfig = storeConfig.home;
  const images = useMemo(() => {
    const sourceList = useInitial
      ? initialImages
      : homeConfig?.heroFotos?.length
        ? homeConfig.heroFotos
        : homeConfig?.heroFotoUrl
          ? [homeConfig.heroFotoUrl]
          : undefined;

    const cleaned = (sourceList || [])
      .map((url) => toSafeImageSrc(url, ""))
      .filter((url): url is string => Boolean(url));

    return cleaned.length > 0 ? cleaned : [DEFAULT_HERO_IMAGE];
  }, [useInitial, initialImages, homeConfig]);

  const [currentIndex, setCurrentIndex] = useState(0);

  // Automatic silent rotation only when more than one banner image is configured (no arrows/dots).
  useEffect(() => {
    if (images.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, HERO_ROTATION_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [images.length]);

  const activeIndex = currentIndex % images.length;

  return (
    <section
      aria-label="Portada principal"
      className="relative w-full overflow-hidden bg-[#0f172a]"
    >
      {/* Altura controlada: máx 340px celular, máx 440px escritorio */}
      <div className="relative w-full min-h-[300px] max-h-[340px] sm:min-h-[380px] sm:max-h-[420px] lg:h-[420px] lg:max-h-[440px] flex items-center">
        {/* Foto ubicada a la derecha en escritorio para lucir el cartel completo sin texto ni filtro encima */}
        <div className="absolute inset-0 sm:left-[36%] lg:left-[38%] right-0">
          {images.map((src, idx) => {
            const isDataUrl = src.startsWith("data:");
            const isActive = idx === activeIndex;
            const className = `object-cover object-[center_20%] transition-opacity duration-700 ${
              isActive ? "opacity-100" : "opacity-0"
            }`;

            return isDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${src}-${idx}`}
                src={src}
                alt={storeName}
                className={`absolute inset-0 w-full h-full ${className}`}
              />
            ) : (
              <Image
                key={`${src}-${idx}`}
                src={src}
                alt={storeName}
                fill
                priority={idx === 0}
                sizes="(max-width: 640px) 100vw, 64vw"
                className={className}
              />
            );
          })}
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
              {title}
            </h1>

            {subtitle && (
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">{subtitle}</p>
            )}

            <div className="pt-1">
              <Link
                href="/catalogo"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-lg bg-brand-cyan hover:bg-brand-cyan-dark text-white font-semibold text-sm sm:text-base transition-colors shadow-sm"
              >
                <span>Ver catálogo</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
