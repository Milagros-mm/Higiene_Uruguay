"use client";

import React from "react";
import Link from "next/link";
import { ShoppingBag, ClipboardList, ArrowRight } from "lucide-react";
import { WhatsAppIcon } from "@/frontend/components/ui/WhatsAppIcon";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";

export default function ComoComprarPage() {
  const { storeConfig } = useAdminCatalog();
  const deliveryEnabled = Boolean(storeConfig.envioDomicilioHabilitado);

  const steps = [
    {
      number: "1",
      icon: ShoppingBag,
      title: "Elegí tus productos",
      description:
        "Recorré el catálogo por categoría o buscador, seleccioná las cantidades que necesitás y agregalas al carrito.",
    },
    {
      number: "2",
      icon: ClipboardList,
      title: deliveryEnabled ? "Completá tus datos y entrega" : "Completá tus datos de retiro",
      description: deliveryEnabled
        ? "Ingresá tu nombre y teléfono (podés comprar sin cuenta), elegí retiro gratis en el local o envío a coordinar por WhatsApp y tu medio de pago preferido."
        : "Ingresá tu nombre y teléfono (podés comprar sin cuenta), seleccioná retiro gratis en nuestro local y elegí tu medio de pago preferido.",
    },
    {
      number: "3",
      icon: WhatsAppIcon,
      title: "Confirmá por WhatsApp",
      description: deliveryEnabled
        ? "Al finalizar, el pedido queda registrado con su número y se abre WhatsApp con el detalle listo para coordinar entrega y pago con nuestro equipo."
        : "Al finalizar, el pedido queda registrado con su número y se abre WhatsApp con el detalle listo para coordinar horario de retiro y pago con nuestro equipo.",
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Cómo comprar" }]} />

        <div className="space-y-2 max-w-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-brand-blue tracking-tight">
            Cómo comprar
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Comprar en Higiene Uruguay es simple y directo, sin necesidad de crear cuenta.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 flex flex-col"
              >
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-brand-cyan">
                    <Icon className="w-5 h-5 stroke-[1.75]" />
                  </div>
                  <span className="text-xs font-bold text-slate-400">Paso {step.number}</span>
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-base font-bold text-brand-blue">{step.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{step.description}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-brand-blue">
              ¿Necesitás presupuesto para tu empresa, club o consorcio?
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Armá tu lista de productos en la sección de cotización mayorista.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/catalogo"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg bg-brand-cyan hover:bg-brand-cyan-dark text-white text-sm font-semibold transition-colors"
            >
              <span>Ir al catálogo</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/mayoristas"
              className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-brand-blue text-sm font-semibold transition-colors"
            >
              <span>Cotización mayorista</span>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
