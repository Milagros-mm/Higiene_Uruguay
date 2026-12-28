"use client";

import React from "react";
import { MapPin, Clock, Phone, Mail, ExternalLink } from "lucide-react";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { formatHoursLines, STORE } from "@/frontend/utils/store";
import { toSafeHttpUrl, toSafeMailtoHref, toSafeTelHref } from "@/frontend/utils/safeUrl";

export default function ContactoPage() {
  const { storeConfig } = useAdminCatalog();

  const storeName = storeConfig.nombre?.trim() || STORE.name;
  const address = storeConfig.direccion?.trim() || STORE.address;
  const hoursLines = formatHoursLines(storeConfig.horarios);
  const showPublicPhone =
    Boolean(storeConfig.mostrarTelefonoPublico) && Boolean(storeConfig.telefono?.trim());
  const phoneDisplay = showPublicPhone ? storeConfig.telefono.trim() : "";
  const phoneHref = phoneDisplay ? toSafeTelHref(phoneDisplay) : "";
  const emailDisplay = storeConfig.email?.trim() || "";
  const emailHref = emailDisplay ? toSafeMailtoHref(emailDisplay) : "";
  const mapsUrl = toSafeHttpUrl(storeConfig.mapsUrl) || STORE.mapsUrl;
  const instagramUrl = toSafeHttpUrl(storeConfig.instagram);
  const facebookUrl = toSafeHttpUrl(storeConfig.facebook);

  const mapEmbedQuery = encodeURIComponent(
    address.toLowerCase().includes("concepción")
      ? address
      : `${address}, Concepción del Uruguay, Entre Ríos`,
  );
  const mapEmbedSrc = `https://maps.google.com/maps?q=${mapEmbedQuery}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Contacto y horarios" }]} />

        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0f172a]">
            Contacto y horarios
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Encontrá nuestra dirección, horarios de atención y cómo llegar al local en Concepción
            del Uruguay.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Izquierda: Datos del local y horarios claros */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-[#0891b2] shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[#0f172a]">Horarios de atención</h2>
                  <div className="text-sm text-slate-600 mt-1.5 space-y-1">
                    {hoursLines.map((line, i) => {
                      const colonIdx = line.indexOf(":");
                      const dayLabel = colonIdx > 0 ? line.slice(0, colonIdx + 1) : "";
                      const ranges = (colonIdx > 0 ? line.slice(colonIdx + 1) : line)
                        .split("·")
                        .map((seg) => seg.trim())
                        .filter(Boolean);
                      return (
                        <p key={i} className="leading-snug">
                          {dayLabel && (
                            <span className="font-semibold text-slate-800 mr-1.5">{dayLabel}</span>
                          )}
                          {ranges.map((range, rIdx) => (
                            <React.Fragment key={rIdx}>
                              {rIdx > 0 && <span className="mx-1.5 text-slate-400">·</span>}
                              <span className="whitespace-nowrap">{range}</span>
                            </React.Fragment>
                          ))}
                        </p>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5 flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-[#0891b2] shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div className="min-w-0 space-y-1">
                  <h2 className="text-sm font-semibold text-[#0f172a]">Dirección del local</h2>
                  <p className="text-sm text-slate-600">{address}</p>
                  {mapsUrl && (
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0891b2] hover:underline pt-1"
                    >
                      <span>Abrir en Google Maps</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {((showPublicPhone && phoneHref) || emailHref || instagramUrl || facebookUrl) && (
                <div className="border-t border-slate-100 pt-5 space-y-3">
                  <h2 className="text-sm font-semibold text-[#0f172a]">Canales de contacto</h2>
                  <div className="space-y-2.5 text-sm text-slate-600">
                    {showPublicPhone && phoneHref && (
                      <div className="flex items-center gap-2.5">
                        <Phone className="w-4 h-4 text-[#0891b2] shrink-0" />
                        <a href={phoneHref} className="font-medium text-[#0f172a] hover:underline">
                          {phoneDisplay}
                        </a>
                      </div>
                    )}
                    {emailHref && (
                      <div className="flex items-center gap-2.5">
                        <Mail className="w-4 h-4 text-[#0891b2] shrink-0" />
                        <a href={emailHref} className="font-medium text-[#0f172a] hover:underline">
                          {emailDisplay}
                        </a>
                      </div>
                    )}
                    {(instagramUrl || facebookUrl) && (
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        {instagramUrl && (
                          <a
                            href={instagramUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0f172a] transition-colors"
                          >
                            <span>Instagram</span>
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </a>
                        )}
                        {facebookUrl && (
                          <a
                            href={facebookUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-[#0f172a] transition-colors"
                          >
                            <span>Facebook</span>
                            <ExternalLink className="w-3 h-3 text-slate-400" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Derecha: Mapa integrado ¿Cómo llegar? */}
          <div className="lg:col-span-7">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-[#0f172a]">¿Cómo llegar?</h2>
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0891b2] hover:underline"
                  >
                    <span>Ver mapa ampliado</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
              <div className="w-full h-[340px] sm:h-[400px] bg-slate-100">
                <iframe
                  title={`Mapa de ubicación de ${storeName}`}
                  src={mapEmbedSrc}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
