"use client";

import React from "react";
import { MapPin, Clock, Phone, Mail, ExternalLink } from "lucide-react";
import { WhatsAppIcon } from "@/frontend/components/ui/WhatsAppIcon";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { formatHoursLines, STORE } from "@/frontend/utils/store";
import { toSafeHttpUrl, toSafeMailtoHref, toSafeTelHref } from "@/frontend/utils/safeUrl";

export default function ContactoPage() {
  const { storeConfig } = useAdminCatalog();

  const address = storeConfig.direccion?.trim() || "";
  const hoursRaw = storeConfig.horarios?.trim() || "";
  const hoursLines = hoursRaw ? formatHoursLines(hoursRaw) : [];
  const showPublicPhone =
    Boolean(storeConfig.mostrarTelefonoPublico) && Boolean(storeConfig.telefono?.trim());
  const phoneDisplay = showPublicPhone ? storeConfig.telefono.trim() : "";
  const phoneHref = phoneDisplay ? toSafeTelHref(phoneDisplay) : "";
  const emailDisplay = storeConfig.email?.trim() || "";
  const emailHref = emailDisplay ? toSafeMailtoHref(emailDisplay) : "";
  const whatsappDigits = (storeConfig.whatsapp || STORE.whatsapp).replace(/\D/g, "");
  const mapsUrl = toSafeHttpUrl(storeConfig.mapsUrl);
  const instagramUrl = toSafeHttpUrl(storeConfig.instagram);
  const facebookUrl = toSafeHttpUrl(storeConfig.facebook);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Contacto" }]} />
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0f172a]">Contacto</h1>
          <p className="text-sm text-slate-600 mt-1">
            {showPublicPhone
              ? "Escribinos por WhatsApp, llamanos o acercate a nuestro local."
              : "Escribinos por WhatsApp o acercate a nuestro local."}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0f172a]">
              <WhatsAppIcon className="w-4 h-4 text-[#25D366]" />
              <span>WhatsApp</span>
            </div>
            <p className="text-sm text-slate-600">
              Atención directa para consultas de productos, pedidos y cotizaciones.
            </p>
            <a
              href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent("Hola, quería hacer una consulta")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 mt-2 px-4 py-2 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-white text-sm font-semibold transition-colors"
            >
              <span>Escribir por WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {(address || mapsUrl) && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0f172a]">
                <MapPin className="w-4 h-4 text-[#0891b2]" />
                <span>Dirección</span>
              </div>
              {address && <p className="text-sm text-slate-600">{address}</p>}
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0891b2] hover:underline pt-1"
                >
                  <span>Cómo llegar en Google Maps</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}

          {hoursLines.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0f172a]">
                <Clock className="w-4 h-4 text-[#0891b2]" />
                <span>Horarios de atención</span>
              </div>
              <div className="text-sm text-slate-600 space-y-0.5">
                {hoursLines.map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
              </div>
            </div>
          )}

          {(Boolean(showPublicPhone && phoneHref) || emailHref || instagramUrl || facebookUrl) && (
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0f172a]">
                <Phone className="w-4 h-4 text-[#0891b2]" />
                <span>Otros canales</span>
              </div>
              <div className="space-y-1.5 text-sm text-slate-600">
                {showPublicPhone && phoneHref && (
                  <div>
                    Teléfono:{" "}
                    <a href={phoneHref} className="font-medium text-[#0f172a] hover:underline">
                      {phoneDisplay}
                    </a>
                  </div>
                )}
                {emailHref && (
                  <div className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <a href={emailHref} className="font-medium text-[#0f172a] hover:underline">
                      {emailDisplay}
                    </a>
                  </div>
                )}
                {instagramUrl && (
                  <div className="flex items-center gap-1.5">
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    <a
                      href={instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#0891b2] hover:underline"
                    >
                      Instagram
                    </a>
                  </div>
                )}
                {facebookUrl && (
                  <div className="flex items-center gap-1.5">
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                    <a
                      href={facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[#0891b2] hover:underline"
                    >
                      Facebook
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
