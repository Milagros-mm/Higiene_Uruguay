"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, MapPin, Clock } from "lucide-react";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { formatHoursLines, STORE } from "@/frontend/utils/store";
import { toSafeImageSrc } from "@/frontend/utils/safeUrl";

export default function SobreNosotrosPage() {
  const { storeConfig } = useAdminCatalog();

  const storeName = storeConfig.nombre || STORE.name;
  const description =
    storeConfig.home?.nuestraTiendaTexto ||
    "En Higiene Uruguay acompañamos a familias, comercios, consorcios e instituciones de Concepción del Uruguay con productos de limpieza profesional, línea para piscinas, papelería institucional y artículos sueltos.";
  const photoUrl = toSafeImageSrc(storeConfig.home?.nuestraTiendaFotoUrl, "/showroom/local.jpg");

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 container mx-auto max-w-5xl px-4 py-8 sm:py-12 space-y-8">
        <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Sobre Nosotros" }]} />
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0f172a]">
            Sobre nosotros
          </h1>
          <p className="text-sm text-slate-600 mt-1">{storeName} · Concepción del Uruguay</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-2">
          <div className="aspect-[4/3] lg:aspect-auto bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl} alt={storeName} className="w-full h-full object-cover" />
          </div>

          <div className="p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">
                {description}
              </p>

              <div className="space-y-2.5 pt-2 text-sm text-slate-600">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-brand-cyan shrink-0 mt-1" />
                  <span>{storeConfig.direccion || STORE.address}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-brand-cyan shrink-0 mt-1" />
                  <div className="space-y-0.5">
                    {formatHoursLines(storeConfig.horarios).map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/catalogo"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm font-semibold transition-colors"
              >
                <span>Ver catálogo</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/mayoristas"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0f172a] text-sm font-semibold transition-colors"
              >
                <span>Cotización mayorista</span>
              </Link>
            </div>
          </div>
        </div>
      </main>

      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
