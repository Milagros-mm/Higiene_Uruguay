"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { STORE } from "@/frontend/utils/store";
import { toSafeImageSrc, toSafeTelHref } from "@/frontend/utils/safeUrl";

export function StoreInfoSection() {
  const { storeConfig } = useAdminCatalog();

  const storeName = storeConfig.nombre || STORE.name;
  const phoneDisplay = storeConfig.telefono || STORE.phoneDisplay;
  const phoneHref = toSafeTelHref(phoneDisplay);
  const photoUrl = toSafeImageSrc(storeConfig.home?.nuestraTiendaFotoUrl, "/showroom/local.jpg");
  const description =
    storeConfig.home?.nuestraTiendaTexto ||
    "Somos tus aliados en limpieza, higiene y desinfección, orientados a comercios, industrias, instituciones y hogares particulares. Visitanos en Concepción del Uruguay y recibí asesoramiento personalizado.";

  return (
    <section
      id="nuestra-tienda"
      className="scroll-mt-24 py-12 sm:py-16 bg-slate-50 border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row items-center gap-10 lg:gap-14">
          {/* Izquierda: Foto del local */}
          <div className="lg:w-1/2 w-full">
            <div className="relative rounded-2xl overflow-hidden shadow-md aspect-[4/3] border border-slate-200 bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl}
                alt={`Sucursal ${storeName}`}
                className="object-cover w-full h-full"
              />
            </div>
          </div>

          {/* Derecha: Presentación breve + accesos a Contacto */}
          <div className="lg:w-1/2 w-full space-y-5">
            <SectionTitle title="Nuestra Tienda" className="mb-0" />

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed whitespace-pre-line">
              {description}
            </p>

            <div className="pt-2 flex flex-wrap gap-3">
              <Link
                href="/contacto"
                className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-lg bg-brand-cyan hover:bg-brand-cyan-dark text-white font-semibold text-sm shadow-xs transition-colors"
              >
                <span>Ver ubicación y horarios</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {phoneDisplay && (
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-lg border border-slate-300 bg-white text-[#0f172a] font-semibold text-sm hover:border-brand-cyan hover:text-brand-cyan transition-colors"
                >
                  <Phone className="w-4 h-4 text-brand-cyan" />
                  <span>{phoneDisplay}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
