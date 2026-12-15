import React from "react";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";

export const metadata = {
  title: "Términos y Condiciones | Higiene Uruguay",
};

export default function TerminosPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <Breadcrumbs
          items={[{ label: "Inicio", href: "/" }, { label: "Términos y Condiciones" }]}
          className="mb-6"
        />
        <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0f172a]">
              Términos y condiciones
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Texto provisional sujeto a revisión final por Higiene Uruguay.
            </p>
          </div>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">1. Modalidad de pedidos</h2>
            <p>
              Los pedidos realizados a través de la tienda online se envían para su confirmación por
              WhatsApp. El pedido queda confirmado una vez que el equipo del local verifica stock,
              entrega y forma de pago con el cliente.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">2. Precios y promociones</h2>
            <p>
              Todos los precios están expresados en pesos argentinos ($ ARS) y pueden actualizarse
              sin previo aviso. Los descuentos por transferencia bancaria y promociones de carrito
              se aplican según las condiciones vigentes publicadas en la tienda.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">3. Productos sueltos</h2>
            <p>
              Los artículos fraccionados o sueltos están sujetos a disponibilidad física en el local
              al momento de preparar el pedido. Ante un faltante, se consultará un reemplazo o se
              descontará del total según la preferencia indicada por el cliente.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">4. Entregas y retiros</h2>
            <p>
              Los horarios de retiro en el local y las condiciones de envío a domicilio en
              Concepción del Uruguay se coordinan directamente por WhatsApp tras confirmar el
              pedido.
            </p>
          </section>
        </article>
      </main>

      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
