import React from "react";
import Link from "next/link";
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
            <p className="text-sm text-slate-600 mt-1">
              Condiciones generales de uso y compra en la tienda online de Higiene Uruguay.
            </p>
          </div>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">1. Modalidad de pedidos</h2>
            <p>
              Los pedidos minoristas armados en la tienda online se envían para su confirmación por
              WhatsApp. El pedido queda confirmado una vez que el equipo del local verifica
              disponibilidad, forma de retiro o entrega y medio de pago con el cliente. Las
              consultas de volumen para comercios, clubes o instituciones se gestionan desde{" "}
              <Link href="/mayoristas" className="text-[#0891b2] font-medium hover:underline">
                Cotización mayorista
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">
              2. Precios, promociones e imágenes
            </h2>
            <p>
              Todos los precios están expresados en pesos argentinos ($ ARS) y pueden actualizarse
              sin previo aviso. Los descuentos por transferencia bancaria y promociones vigentes se
              aplican según las condiciones publicadas al momento de confirmar el pedido. Las fotos
              publicadas en el catálogo son ilustrativas.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">
              3. Disponibilidad y productos sueltos
            </h2>
            <p>
              Los productos, incluidos los artículos sueltos o fraccionados, están sujetos a
              disponibilidad física en el local al momento de preparar el pedido. Los productos
              sueltos se entregan en envase genérico etiquetado. Ante cualquier faltante, se acuerda
              un reemplazo o se descuenta del total antes de entregar.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">4. Retiros y entregas</h2>
            <p>
              El retiro en el local en Concepción del Uruguay es sin cargo dentro de los horarios de
              atención publicados. Cuando el servicio de entrega a domicilio se encuentre activo, su
              disponibilidad, franja horaria y costo se coordinan por WhatsApp al confirmar el
              pedido. Es responsabilidad del cliente brindar datos de contacto y dirección exactos.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">
              5. Cancelaciones, cambios y devoluciones
            </h2>
            <p>
              Podés cancelar un pedido avisando por WhatsApp antes de que sea retirado o despachado.
              Para cambios, faltantes o productos con falla, rigen las condiciones detalladas en{" "}
              <Link
                href="/cambios-y-devoluciones"
                className="text-[#0891b2] font-medium hover:underline"
              >
                Cambios y devoluciones
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">6. Privacidad de datos</h2>
            <p>
              El tratamiento de los datos personales proporcionados al comprar o registrarte se rige
              por nuestra{" "}
              <Link href="/privacidad" className="text-[#0891b2] font-medium hover:underline">
                Política de privacidad
              </Link>
              .
            </p>
          </section>
        </article>
      </main>

      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
