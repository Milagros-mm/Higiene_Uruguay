"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { Phone, Mail, CreditCard, ArrowRight, MessageCircle } from "lucide-react";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { getVisibleCategoriesWithProducts } from "@/frontend/services/storeData";
import { STORE } from "@/frontend/utils/store";
import {
  toSafeHttpUrl,
  toSafeImageSrc,
  toSafeMailtoHref,
  toSafeTelHref,
} from "@/frontend/utils/safeUrl";

export function Footer() {
  const { storeConfig, rubros, subrubros, productos } = useAdminCatalog();

  const visibleCategories = useMemo(
    () => getVisibleCategoriesWithProducts(rubros, subrubros, productos).filter((c) => !c.isOther),
    [rubros, subrubros, productos],
  );

  const enabledPayments = useMemo(
    () => storeConfig.mediosPago.filter((m) => m.habilitado),
    [storeConfig.mediosPago],
  );

  const storeName = storeConfig.nombre || STORE.name;
  const logoUrl = toSafeImageSrc(storeConfig.logoUrl, "/logotipo.png");
  const phoneDisplay = storeConfig.telefono || STORE.phoneDisplay;
  const phoneHref = toSafeTelHref(phoneDisplay);
  const whatsappDigits = (storeConfig.whatsapp || STORE.whatsapp).replace(/\D/g, "");
  const instagramUrl = toSafeHttpUrl(storeConfig.instagram || STORE.instagramUrl);
  const email = storeConfig.email || "";
  const emailHref = toSafeMailtoHref(email);
  const transferPct = storeConfig.descuentoTransferenciaPorcentaje || 0;

  return (
    <footer className="bg-[#0f172a] text-slate-300 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 md:py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          {/* 1. Logo versión blanca y redes */}
          <div>
            <Link href="/" className="mb-4 inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoUrl}
                alt={storeName}
                className="h-11 w-auto max-w-[190px] object-contain brightness-0 invert"
              />
            </Link>
            <p className="text-sm text-slate-300 mb-6 leading-relaxed">
              Productos de limpieza profesional, desinfección y mantenimiento en Concepción del
              Uruguay.
            </p>
            <div className="flex gap-4">
              {instagramUrl && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-slate-300 hover:text-white transition-colors"
                  aria-label="Instagram"
                >
                  <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </a>
              )}
              <a
                href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent("Hola, quería hacer una consulta")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-300 hover:text-[#25D366] transition-colors"
                aria-label="WhatsApp"
              >
                <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24">
                  <path d="M12.012 2C6.486 2 2 6.486 2 12.012c0 1.764.462 3.486 1.326 5L2 22l5.127-1.309A9.972 9.972 0 0 0 12.012 22c5.526 0 10.012-4.486 10.012-10.012C22.024 6.486 17.538 2 12.012 2zm.006 18.397c-1.492 0-2.953-.396-4.237-1.157l-.304-.18-3.14.802.817-3.056-.196-.312A8.347 8.347 0 0 1 3.654 12c0-4.606 3.748-8.354 8.364-8.354 4.615 0 8.363 3.748 8.363 8.354 0 4.607-3.748 8.355-8.363 8.355l-.006.042zm4.595-6.284c-.251-.126-1.492-.738-1.724-.823-.232-.084-.402-.126-.571.126-.169.252-.65.823-.798.992-.148.169-.296.19-.547.064-.251-.126-1.066-.393-2.03-1.254-.75-.67-1.256-1.5-1.404-1.752-.148-.252-.016-.388.11-.514.113-.113.251-.295.377-.442.126-.148.169-.253.252-.422.084-.169.042-.317-.021-.443-.064-.127-.571-1.378-.782-1.888-.206-.497-.417-.43-.571-.437-.148-.007-.318-.007-.487-.007-.17 0-.444.064-.676.317-.233.253-.889.866-.889 2.112 0 1.246.91 2.45 1.037 2.62.127.169 1.787 2.727 4.331 3.824 2.052.887 2.45.711 2.915.669.465-.042 1.492-.612 1.703-1.203.211-.591.211-1.097.148-1.203-.064-.106-.233-.169-.485-.295z" />
                </svg>
              </a>
            </div>
          </div>

          {/* 2. Categorías */}
          <div>
            <h3 className="font-display text-sm font-semibold tracking-normal text-white mb-4">
              Categorías
            </h3>
            <ul className="space-y-2 text-sm text-slate-300">
              {visibleCategories.map((cat) => (
                <li key={cat.id}>
                  <Link
                    href={`/catalogo?rubro=${encodeURIComponent(cat.slug)}`}
                    className="hover:text-white transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* 3. Ayuda */}
          <div>
            <h3 className="font-display text-sm font-semibold tracking-normal text-white mb-4">
              Ayuda
            </h3>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link href="/como-comprar" className="hover:text-white transition-colors">
                  Cómo comprar
                </Link>
              </li>
              <li>
                <Link href="/sobre-nosotros" className="hover:text-white transition-colors">
                  Sobre nosotros
                </Link>
              </li>
              <li>
                <Link href="/contacto" className="hover:text-white transition-colors">
                  Contacto
                </Link>
              </li>
              <li>
                <Link href="/terminos" className="hover:text-white transition-colors">
                  Términos y condiciones
                </Link>
              </li>
              <li>
                <Link href="/privacidad" className="hover:text-white transition-colors">
                  Política de privacidad
                </Link>
              </li>
            </ul>
          </div>

          {/* 4. Contacto mínimo y medios de pago (el detalle completo vive en /contacto) */}
          <div className="space-y-4">
            <div>
              <h3 className="font-display text-sm font-semibold tracking-normal text-white mb-3">
                Contacto
              </h3>
              <ul className="space-y-2 text-sm text-slate-300">
                {phoneDisplay && (
                  <li className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-[#22d3ee] shrink-0" />
                    <a href={phoneHref} className="hover:text-white transition-colors">
                      {phoneDisplay}
                    </a>
                  </li>
                )}
                <li className="flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-[#25D366] shrink-0" />
                  <a
                    href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent("Hola, quería hacer una consulta")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white transition-colors"
                  >
                    WhatsApp directo
                  </a>
                </li>
                {email && (
                  <li className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#22d3ee] shrink-0" />
                    <a href={emailHref} className="hover:text-white transition-colors break-all">
                      {email}
                    </a>
                  </li>
                )}
                <li className="pt-1">
                  <Link
                    href="/contacto"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#22d3ee] hover:underline"
                  >
                    <span>Ver dirección y horarios</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </li>
              </ul>
            </div>

            {enabledPayments.length > 0 && (
              <div>
                <h3 className="font-display text-sm font-semibold tracking-normal text-white mb-2 flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-[#22d3ee]" />
                  <span>Medios de pago</span>
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {enabledPayments.map((m) => (
                    <span
                      key={m.id}
                      className="inline-flex px-2.5 py-1 rounded-md bg-white/10 border border-white/15 text-xs text-slate-100"
                    >
                      {m.nombre}
                      {m.id === "transferencia" && transferPct > 0 ? ` (-${transferPct}%)` : ""}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800 text-center text-sm text-slate-400">
          <p>
            &copy; {new Date().getFullYear()} {storeName}. Todos los derechos reservados.
          </p>
        </div>
      </div>
    </footer>
  );
}
