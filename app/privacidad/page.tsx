import React from "react";
import Link from "next/link";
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
            <p className="text-sm text-slate-600 mt-1">
              Cómo cuidamos y utilizamos la información personal en Higiene Uruguay.
            </p>
          </div>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">1. Datos que recopilamos</h2>
            <p>
              Recopilamos únicamente los datos que nos brindás de forma voluntaria al realizar un
              pedido, crear una cuenta opcional o solicitar una cotización mayorista: nombre y
              apellido, teléfono/WhatsApp, correo electrónico, dirección de entrega y, únicamente en
              solicitudes de <strong>Cotización mayorista</strong>, el nombre de la empresa o
              institución y el CUIT si decidís informarlos.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">2. Uso de la información</h2>
            <p>
              Tus datos se utilizan exclusivamente para preparar y coordinar tus pedidos, responder
              cotizaciones mayoristas y agilizar tus futuras compras. No vendemos, alquilamos ni
              cedemos información personal a terceros.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">
              3. Datos de pago y cookies técnicas
            </h2>
            <p>
              Esta tienda no procesa pagos con tarjeta en línea ni almacena datos de tarjetas
              bancarias. Utilizamos únicamente cookies técnicas y almacenamiento del navegador
              necesarios para mantener tu carrito, tu sesión iniciada y tus preferencias básicas de
              navegación.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">
              4. Derechos sobre tus datos y baja de cuenta (Ley 25.326)
            </h2>
            <p>
              De acuerdo con la Ley N.º 25.326 de Protección de Datos Personales de la República
              Argentina, podés acceder, actualizar o solicitar la supresión de tus datos en
              cualquier momento. Comprar con cuenta es opcional; si decidís registrarte, podés
              editar tus datos o dar de baja tu cuenta web directamente desde{" "}
              <Link href="/cuenta" className="text-[#0891b2] font-medium hover:underline">
                Mi cuenta
              </Link>
              . Al darte de baja, se eliminan tus credenciales de acceso y tu perfil activo; si
              realizaste compras previas ya cerradas, el comercio conserva el comprobante del pedido
              únicamente para respaldo contable y ante eventuales reclamos.
            </p>
          </section>

          <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
            <h2 className="text-base font-semibold text-[#0f172a]">5. Seguridad y contacto</h2>
            <p>
              Aplicamos medidas técnicas de seguridad (conexión cifrada HTTPS y contraseñas
              protegidas) para resguardar tu información. Ante cualquier consulta sobre esta
              política podés comunicarte a través de los canales indicados en{" "}
              <Link href="/contacto" className="text-[#0891b2] font-medium hover:underline">
                Contacto y horarios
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
