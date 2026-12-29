import React from "react";
import Link from "next/link";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";

export const metadata = {
  title: "Cambios y devoluciones | Higiene Uruguay",
  description:
    "Conocé las condiciones de cambios, devoluciones y revisión de pedidos en Higiene Uruguay.",
};

export default function CambiosYDevolucionesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <Breadcrumbs
          items={[{ label: "Inicio", href: "/" }, { label: "Cambios y devoluciones" }]}
          className="mb-6"
        />

        <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0f172a]">
              Cambios y devoluciones
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Queremos que cada pedido llegue en perfectas condiciones. Acá te detallamos cómo
              resolvemos cambios, faltantes o inconvenientes.
            </p>
          </div>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">
              1. Revisión al recibir o retirar tu pedido
            </h2>
            <p>
              Te recomendamos controlar los productos al momento de retirar en el local o recibir tu
              entrega. Si detectás un producto dañado, roto, equivocado o algún faltante, avisanos
              dentro de las <strong>48 horas</strong> de recibido con tu número de pedido y una foto
              para resolverlo a la brevedad.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">
              2. Cambios sin cargo por falla o error de armado
            </h2>
            <p>Cambiamos el producto o ajustamos el importe sin costo adicional cuando:</p>
            <ul className="list-disc pl-5 space-y-1 text-slate-700">
              <li>Recibiste un producto distinto al solicitado en tu pedido.</li>
              <li>El envase o artículo llegó dañado o con pérdida.</li>
              <li>El producto presenta una falla de fabricación.</li>
            </ul>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">3. Cambios por otro producto</h2>
            <p>
              Si querés cambiar un artículo por otro, podés hacerlo dentro de los{" "}
              <strong>7 días corridos</strong> posteriores a la compra acercándote a nuestro local
              con el comprobante o número de pedido, siempre que el producto se encuentre sin abrir,
              sin uso y en su envase original intacto.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">
              4. Productos que no admiten cambio ni devolución
            </h2>
            <p>Salvo que presenten una falla de origen o un error de armado, no aceptamos:</p>
            <ul className="list-disc pl-5 space-y-1 text-slate-700">
              <li>Líquidos sueltos o fraccionados cuyo envase ya fue abierto.</li>
              <li>Productos abiertos, probados o con signos de uso.</li>
              <li>Artículos de higiene y cuidado personal abiertos.</li>
              <li>
                Elementos de desgaste diario una vez utilizados (paños, rejillas, mopas, esponjas).
              </li>
              <li>Daños ocasionados por un uso distinto al indicado en el envase.</li>
            </ul>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">5. Cómo gestionar un cambio</h2>
            <ol className="list-decimal pl-5 space-y-1 text-slate-700">
              <li>Tené a mano tu número de pedido o comprobante de compra.</li>
              <li>Si el artículo llegó dañado o equivocado, sacale una foto.</li>
              <li>
                Acercate al local en nuestros{" "}
                <Link href="/contacto" className="text-[#0891b2] font-medium hover:underline">
                  horarios de atención
                </Link>{" "}
                o comunicate por el canal donde coordinaste tu pedido para acordar la solución.
              </li>
            </ol>
          </section>
        </article>
      </main>

      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
