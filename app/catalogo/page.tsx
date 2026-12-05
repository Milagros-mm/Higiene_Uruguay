import React, { Suspense } from "react";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { CatalogLayout } from "@/frontend/components/catalog/CatalogLayout";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";
import { Loader2 } from "lucide-react";

export const metadata = {
  title: "Catálogo | Higiene Uruguay",
  description:
    "Productos de limpieza e higiene profesional, piscinas, papelería institucional y artículos sueltos en Concepción del Uruguay.",
};

export default function CatalogoPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-6 sm:py-8 max-w-7xl">
        <Suspense
          fallback={
            <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-[#06b6d4]" />
              <p className="text-sm text-slate-500">Cargando catálogo...</p>
            </div>
          }
        >
          <CatalogLayout />
        </Suspense>
      </main>

      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
