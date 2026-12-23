"use client";

import React from "react";
import { Truck, Store, LayoutGrid, CreditCard, Tags } from "lucide-react";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";

interface BenefitsStripProps {
  initialDeliveryEnabled?: boolean;
  initialTransferDiscountPercent?: number;
}

export function BenefitsStrip({
  initialDeliveryEnabled,
  initialTransferDiscountPercent,
}: BenefitsStripProps) {
  const { storeConfig, isHydrated } = useAdminCatalog();
  const useInitial =
    !isHydrated &&
    (initialDeliveryEnabled !== undefined || initialTransferDiscountPercent !== undefined);

  const deliveryEnabled = useInitial
    ? Boolean(initialDeliveryEnabled)
    : Boolean(storeConfig.envioDomicilioHabilitado);

  const transferDiscountRaw = useInitial
    ? Number(initialTransferDiscountPercent || 0)
    : Number(storeConfig.descuentoTransferenciaPorcentaje || 0);

  const transferEnabled = useInitial
    ? true
    : (storeConfig.mediosPago?.some((m) => m.id === "transferencia" && m.habilitado) ?? true);

  const deliveryItem = deliveryEnabled
    ? { icon: Truck, label: "Retiro en local o envío" }
    : { icon: Store, label: "Retiro gratis en el local" };

  const paymentLabel =
    transferEnabled && transferDiscountRaw > 0
      ? `${transferDiscountRaw}% OFF con transferencia`
      : "Transferencia o efectivo";

  const items = [
    deliveryItem,
    { icon: LayoutGrid, label: "Más de 1.000 productos" },
    { icon: CreditCard, label: paymentLabel },
    { icon: Tags, label: "Venta minorista y mayorista" },
  ];

  return (
    <section
      aria-label="Beneficios de la tienda"
      className="w-full bg-white border-b border-slate-200"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {items.map((item) => {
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
