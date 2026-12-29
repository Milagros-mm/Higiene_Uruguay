"use client";

import React from "react";
import Link from "next/link";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { formatHoursLines, STORE } from "@/frontend/utils/store";

export default function PreguntasFrecuentesPage() {
  const { storeConfig } = useAdminCatalog();

  const address = storeConfig.direccion?.trim() || STORE.address;
  const hoursLines = formatHoursLines(storeConfig.horarios);
  const deliveryEnabled = Boolean(storeConfig.envioDomicilioHabilitado);
  const transferDiscount = Number(storeConfig.descuentoTransferenciaPorcentaje || 0);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Preguntas frecuentes" }]} />

        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0f172a]">
            Preguntas frecuentes
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Respuestas rápidas sobre compras, productos sueltos, retiros, pagos y cotizaciones
            mayoristas.
          </p>
        </div>

        <div className="space-y-6">
          {/* Bloque 1: Compras y productos */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
            <h2 className="text-base font-bold text-[#0f172a] border-b border-slate-100 pb-3">
              Compras y catálogo
            </h2>

            <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
              <div>
                <h3 className="font-semibold text-[#0f172a]">¿Hay un monto mínimo de compra?</h3>
                <p className="mt-1">
                  No hay monto mínimo de compra: podés armar tu pedido desde un solo producto.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-[#0f172a]">
                  ¿Necesito crear una cuenta para comprar?
                </h3>
                <p className="mt-1">
                  No. Comprar con cuenta es totalmente opcional. Si elegís registrarte, podés
                  guardar tus datos de contacto y consultar el historial de tus pedidos.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-[#0f172a]">
                  ¿Cómo vienen presentados los productos sueltos?
                </h3>
                <p className="mt-1">
                  Los productos identificados como <strong>Suelto</strong> se entregan en envase
                  genérico etiquetado. Las imágenes de la tienda son ilustrativas; el producto y su
                  calidad son exactamente los mismos que encontrás en el local.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-[#0f172a]">
                  ¿Qué pasa si al preparar mi pedido falta algún producto?
                </h3>
                <p className="mt-1">
                  Te avisamos antes de confirmar el retiro o la entrega para que elijas un producto
                  equivalente o lo descontemos directamente del total.
                </p>
              </div>
            </div>
          </section>

          {/* Bloque 2: Retiro y entregas */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
            <h2 className="text-base font-bold text-[#0f172a] border-b border-slate-100 pb-3">
              {deliveryEnabled ? "Retiro en el local y entregas" : "Retiro en el local"}
            </h2>

            <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
              <div>
                <h3 className="font-semibold text-[#0f172a]">
                  ¿Dónde puedo retirar mi pedido y en qué horarios?
                </h3>
                <p className="mt-1">
                  El retiro en nuestro local ({address}) es siempre sin cargo. Nuestros horarios de
                  atención son: {hoursLines.join(" · ")}.
                </p>
              </div>

              {deliveryEnabled && (
                <div>
                  <h3 className="font-semibold text-[#0f172a]">¿Hacen envíos a domicilio?</h3>
                  <p className="mt-1">
                    Sí, coordinamos entregas en Concepción del Uruguay al confirmar tu pedido por
                    WhatsApp, donde te informamos disponibilidad, horario estimado y costo según tu
                    zona.
                  </p>
                </div>
              )}

              <div>
                <h3 className="font-semibold text-[#0f172a]">
                  ¿Puede pasar a retirar otra persona mi pedido?
                </h3>
                <p className="mt-1">
                  Sí. Solo avisanos al coordinar el pedido por WhatsApp el nombre de la persona que
                  va a retirar junto con el número de pedido.
                </p>
              </div>
            </div>
          </section>

          {/* Bloque 3: Pagos y mayoristas */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
            <h2 className="text-base font-bold text-[#0f172a] border-b border-slate-100 pb-3">
              Medios de pago y compras mayoristas
            </h2>

            <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
              <div>
                <h3 className="font-semibold text-[#0f172a]">¿Qué medios de pago aceptan?</h3>
                <p className="mt-1">
                  Trabajamos con <strong>efectivo</strong> y <strong>transferencia bancaria</strong>
                  , que se coordinan directamente al confirmar tu pedido por WhatsApp.
                  {transferDiscount > 0
                    ? ` Actualmente contamos con un ${transferDiscount}% de descuento abonando por transferencia bancaria (no acumulable con productos que ya tengan oferta vigente).`
                    : ""}
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-[#0f172a]">
                  ¿Venden a empresas, comercios, clubes o consorcios?
                </h3>
                <p className="mt-1">
                  Sí. Podés armar tu lista de productos y cantidades desde nuestra sección de{" "}
                  <Link href="/mayoristas" className="text-[#0891b2] font-semibold hover:underline">
                    Cotización mayorista
                  </Link>{" "}
                  para recibir un presupuesto a medida.
                </p>
              </div>

              <div>
                <h3 className="font-semibold text-[#0f172a]">
                  ¿Cómo funcionan los cambios y devoluciones?
                </h3>
                <p className="mt-1">
                  Podés consultar el detalle completo en nuestra sección de{" "}
                  <Link
                    href="/cambios-y-devoluciones"
                    className="text-[#0891b2] font-semibold hover:underline"
                  >
                    Cambios y devoluciones
                  </Link>
                  .
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>

      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
