"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { WhatsAppIcon } from "@/frontend/components/ui/WhatsAppIcon";
import { getVisibleCategoriesWithProducts } from "@/frontend/services/storeData";
import { STORE } from "@/frontend/utils/store";
import { toSafeHttpUrl, toSafeImageSrc } from "@/frontend/utils/safeUrl";

export function Footer() {
  const { storeConfig, rubros, subrubros, productos } = useAdminCatalog();

  const visibleCategories = useMemo(
    () => getVisibleCategoriesWithProducts(rubros, subrubros, productos).filter((c) => !c.isOther),
    [rubros, subrubros, productos],
  );

  const storeName = storeConfig.nombre || STORE.name;
  const logoUrl = toSafeImageSrc(storeConfig.logoUrl, "/logotipo.png");
  const whatsappDigits = (storeConfig.whatsapp || STORE.whatsapp).replace(/\D/g, "");
  const instagramUrl = toSafeHttpUrl(storeConfig.instagram);
  const facebookUrl = toSafeHttpUrl(storeConfig.facebook);

  return (
    <footer className="bg-[#0f172a] text-slate-300 border-t border-slate-800">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 md:py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 lg:gap-12">
          {/* 1. Logo, descripción breve y redes */}
          <div>
            <Link href="/" className="mb-4 inline-block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoUrl}
                alt={storeName}
                className="h-11 w-auto max-w-[190px] object-contain brightness-0 invert"
              />
            </Link>
            <p className="text-sm text-slate-300 mb-5 leading-relaxed max-w-sm">
              Productos de limpieza profesional, desinfección y mantenimiento en Concepción del
              Uruguay.
            </p>
            <div className="flex gap-3">
              {instagramUrl && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center transition-colors"
                  aria-label="Instagram"
                >
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </a>
              )}
              {facebookUrl && (
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 w-9 rounded-full bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center transition-colors"
                  aria-label="Facebook"
                >
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24">
                    <path d="M22.675 0h-21.35c-.732 0-1.325.593-1.325 1.325v21.351c0 .731.593 1.324 1.325 1.324h11.495v-9.294h-3.128v-3.622h3.128v-2.671c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12v9.293h6.116c.73 0 1.323-.593 1.323-1.325v-21.35c0-.732-.593-1.325-1.325-1.325z" />
                  </svg>
                </a>
              )}
              <a
                href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent("Hola, quería hacer una consulta")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 w-9 rounded-full bg-white/10 hover:bg-[#25D366]/20 text-slate-200 hover:text-[#25D366] flex items-center justify-center transition-colors"
                aria-label="WhatsApp"
              >
                <WhatsAppIcon className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* 2. Categorías */}
          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white mb-4">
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

          {/* 3. Información y ayuda */}
          <div>
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-white mb-4">
              Información
            </h3>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>
                <Link href="/como-comprar" className="hover:text-white transition-colors">
                  Cómo comprar
                </Link>
              </li>
              <li>
                <Link href="/preguntas-frecuentes" className="hover:text-white transition-colors">
                  Preguntas frecuentes
                </Link>
              </li>
              <li>
                <Link href="/cambios-y-devoluciones" className="hover:text-white transition-colors">
                  Cambios y devoluciones
                </Link>
              </li>
              <li>
                <Link href="/sobre-nosotros" className="hover:text-white transition-colors">
                  Sobre nosotros
                </Link>
              </li>
              <li>
                <Link href="/mayoristas" className="hover:text-white transition-colors">
                  Cotización mayorista
                </Link>
              </li>
              <li>
                <Link href="/contacto" className="hover:text-white transition-colors">
                  Contacto y horarios
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm text-slate-400">
          <p>
            &copy; {new Date().getFullYear()} {storeName}. Todos los derechos reservados.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/terminos" className="hover:text-white transition-colors">
              Términos y condiciones
            </Link>
            <span aria-hidden="true">·</span>
            <Link href="/privacidad" className="hover:text-white transition-colors">
              Política de privacidad
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
