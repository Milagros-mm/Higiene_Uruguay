"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Building2 } from "lucide-react";

export function WholesaleBannerSection() {
  return (
    <section
      aria-label="Cotización mayorista"
      className="py-12 sm:py-16 bg-slate-50 border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="rounded-2xl bg-[#0f172a] border border-slate-800 p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-md">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="w-12 h-12 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-brand-cyan shrink-0">
              <Building2 className="w-6 h-6 stroke-[1.75]" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-normal text-white">
                ¿Comprás por mayor?
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                Atendemos comercios, clubes, consorcios, gastronomía e instituciones. Armá tu lista
                de productos y cantidades y te pasamos la cotización por WhatsApp.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            <Link
              href="/mayoristas"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-lg bg-brand-cyan hover:bg-brand-cyan-dark text-white font-semibold text-sm sm:text-base transition-colors shadow-sm w-full sm:w-auto"
            >
              <span>Pedir cotización mayorista</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
