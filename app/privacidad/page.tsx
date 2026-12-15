import React from "react";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";

export const metadata = {
  title: "Política de Privacidad | Higiene Uruguay",
};

export default function PrivacidadPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <Breadcrumbs
          items={[{ label: "Inicio", href: "/" }, { label: "Política de Privacidad" }]}
          className="mb-6"
        />
        <article className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0f172a]">
              Política de privacidad
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Texto provisional sujeto a revisión final por Higiene Uruguay.
            </p>
          </div>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">1. Datos que recopilamos</h2>
            <p>
              Utilizamos únicamente los datos que nos brindás al armar un pedido, solicitar una
              cotización mayorista o crear tu cuenta opcional: nombre y apellido, teléfono/WhatsApp,
              correo electrónico, dirección de entrega y, si sos empresa o institución, razón social
              y CUIT.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">2. Uso de la información</h2>
            <p>
              Tus datos se emplean exclusivamente para gestionar y entregar tus pedidos, responder
              consultas por WhatsApp y agilizar futuras compras. No vendemos ni cedemos información
              personal a terceros.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">
              3. Control de tus datos y cuenta
            </h2>
            <p>
              Podés comprar sin crear una cuenta. Si decidís registrarte, podés editar tus datos o
              eliminar tu cuenta en cualquier momento desde la sección &ldquo;Mi cuenta&rdquo;.
            </p>
          </section>
        </article>
      </main>

      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
