"use client";

import React from "react";
import { Truck, Tags, CreditCard } from "lucide-react";
import { WhatsAppIcon } from "@/frontend/components/ui/WhatsAppIcon";

const BENEFIT_ITEMS = [
  { icon: Truck, label: "Retiro en local · Envíos a coordinar" },
  { icon: Tags, label: "Mayorista y minorista" },
  { icon: CreditCard, label: "Pago coordinado por WhatsApp" },
  { icon: WhatsAppIcon, label: "Atención por WhatsApp" },
];

export function BenefitsStrip() {
  return (
    <section
      aria-label="Beneficios de la tienda"
      className="w-full bg-white border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {BENEFIT_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center justify-start lg:justify-center gap-2.5 py-1"
              >
                <Icon className="w-5 h-5 text-brand-cyan stroke-[1.75] shrink-0" />
                <span className="text-xs sm:text-sm font-semibold text-[#0f172a] leading-snug">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
