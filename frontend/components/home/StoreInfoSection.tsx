"use client";

import React from "react";
import Image from "next/image";
import { ArrowRight, MapPin, Clock, Phone } from "lucide-react";
import { SectionTitle } from "@/components/ui/SectionTitle";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { formatHoursLines, STORE } from "@/frontend/utils/store";
import { toSafeHttpUrl, toSafeImageSrc, toSafeTelHref } from "@/frontend/utils/safeUrl";

interface StoreInfoSectionProps {
  initialConfig?: {
    nombre?: string;
    direccion?: string;
    horarios?: string;
    mostrarTelefonoPublico?: boolean;
    telefono?: string;
    mapsUrl?: string;
    nuestraTiendaFotoUrl?: string;
    nuestraTiendaTexto?: string;
  };
}

export function StoreInfoSection({ initialConfig }: StoreInfoSectionProps) {
  const { storeConfig, isHydrated } = useAdminCatalog();
  const useInitial = !isHydrated && Boolean(initialConfig);

  const storeName = (useInitial ? initialConfig?.nombre : storeConfig.nombre) || STORE.name;
  const address = (useInitial ? initialConfig?.direccion : storeConfig.direccion)?.trim() || "";
  const hoursRaw = (useInitial ? initialConfig?.horarios : storeConfig.horarios)?.trim() || "";
  const hoursLines = hoursRaw ? formatHoursLines(hoursRaw) : [];
  const showPublicPhone = Boolean(
    useInitial ? initialConfig?.mostrarTelefonoPublico : storeConfig.mostrarTelefonoPublico,
  );
  const rawPhone = (useInitial ? initialConfig?.telefono : storeConfig.telefono)?.trim() || "";
  const phoneDisplay = showPublicPhone ? rawPhone : "";
  const phoneHref = phoneDisplay ? toSafeTelHref(phoneDisplay) : "";
  const mapsUrl = toSafeHttpUrl(useInitial ? initialConfig?.mapsUrl : storeConfig.mapsUrl);
  const photoUrl = toSafeImageSrc(
    useInitial ? initialConfig?.nuestraTiendaFotoUrl : storeConfig.home?.nuestraTiendaFotoUrl,
    "/showroom/local.jpg",
  );
  const description =
    (useInitial ? initialConfig?.nuestraTiendaTexto : storeConfig.home?.nuestraTiendaTexto) ||
    "Somos tus aliados en limpieza, higiene y desinfección, orientados a comercios, industrias, instituciones y hogares particulares. Visitanos y recibí asesoramiento personalizado.";

  return (
    <section
      id="nuestra-tienda"
      className="scroll-mt-24 py-12 sm:py-16 bg-slate-50 border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col lg:flex-row items-center gap-10 lg:gap-14">
          {/* Izquierda: Foto del local */}
          <div className="lg:w-1/2 w-full">
            <div className="relative rounded-2xl overflow-hidden shadow-md aspect-[4/3] border border-slate-200 bg-white">
              {photoUrl.startsWith("data:") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photoUrl}
                  alt={`Sucursal ${storeName}`}
                  className="object-cover w-full h-full"
                />
              ) : (
                <Image
                  src={photoUrl}
                  alt={`Sucursal ${storeName}`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              )}
            </div>
          </div>

          {/* Derecha: Texto e información */}
          <div className="lg:w-1/2 w-full space-y-5">
            <SectionTitle title="Nuestra Tienda" className="mb-0" />

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed whitespace-pre-line">
              {description}
            </p>

            {(address || hoursLines.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {address && (
                  <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-brand-cyan shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm text-[#0f172a]">Ubicación</h3>
                      <p className="text-xs text-slate-600 mt-0.5">{address}</p>
                    </div>
                  </div>
                )}

                {hoursLines.length > 0 && (
                  <div className="bg-white p-4 rounded-xl border border-slate-200 flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-brand-cyan shrink-0">
                      <Clock className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm text-[#0f172a]">Horarios</h3>
                      <div className="text-xs text-slate-600 mt-1 space-y-1">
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
                                <span className="font-semibold text-slate-800 mr-1">
                                  {dayLabel}
                                </span>
                              )}
                              {ranges.map((range, rIdx) => (
                                <React.Fragment key={rIdx}>
                                  {rIdx > 0 && <span className="mx-1 text-slate-400">·</span>}
                                  <span className="whitespace-nowrap">{range}</span>
                                </React.Fragment>
                              ))}
                            </p>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="pt-2 flex flex-wrap gap-3">
              {mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-lg bg-brand-cyan hover:bg-brand-cyan-dark text-white font-semibold text-sm shadow-xs transition-colors"
                >
                  <span>Cómo llegar</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              )}
              {showPublicPhone && phoneHref && (
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-2 px-5 min-h-[44px] rounded-lg border border-slate-300 bg-white text-[#0f172a] font-semibold text-sm hover:border-brand-cyan hover:text-brand-cyan transition-colors"
                >
                  <Phone className="w-4 h-4 text-brand-cyan" />
                  <span>{phoneDisplay}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
