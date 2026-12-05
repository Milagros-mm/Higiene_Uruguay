"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumbs({ items, className = "" }: BreadcrumbsProps) {
  const router = useRouter();
  const previousItem = items.length >= 2 ? items[items.length - 2] : null;
  const currentItem = items.length >= 1 ? items[items.length - 1] : null;

  return (
    <nav aria-label="Ruta de navegación" className={className}>
      {/* Versión corta en celular: ‹ Volver */}
      <div className="sm:hidden flex items-center justify-between gap-2">
        {previousItem?.href ? (
          <Link
            href={previousItem.href}
            className="inline-flex items-center gap-1 min-h-[44px] -ml-1.5 px-1.5 text-sm font-medium text-slate-600 hover:text-brand-cyan transition-colors"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span>Volver</span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-1 min-h-[44px] -ml-1.5 px-1.5 text-sm font-medium text-slate-600 hover:text-brand-cyan transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span>Volver</span>
          </button>
        )}

        {currentItem && (
          <span className="text-xs font-semibold text-brand-cyan truncate max-w-[60%]">
            {currentItem.label}
          </span>
        )}
      </div>

      {/* Versión completa en tablet y escritorio */}
      <ol className="hidden sm:flex items-center flex-wrap gap-2 text-sm text-slate-500">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-2">
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="text-slate-500 hover:text-brand-cyan hover:underline transition-colors rounded-xs"
                >
                  {item.label}
                </Link>
              ) : (
                <span className={isLast ? "text-brand-cyan font-semibold" : "text-slate-600"}>
                  {item.label}
                </span>
              )}

              {!isLast && (
                <span className="text-slate-400 select-none text-xs" aria-hidden="true">
                  &gt;
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
