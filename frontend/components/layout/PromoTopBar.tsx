"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Truck } from "lucide-react";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { useCart } from "@/frontend/context/CartContext";
import { money } from "@/frontend/utils/store";

const ROTATION_INTERVAL_MS = 5000;
const FADE_TRANSITION_MS = 280;

export function PromoTopBar() {
  const { storeConfig } = useAdminCatalog();
  const { promoConfig } = useCart();

  const messages = useMemo(() => {
    const items: string[] = [];

    if (promoConfig.isActive && promoConfig.bannerText?.trim()) {
      items.push(promoConfig.bannerText.trim());
    } else if (
      promoConfig.isActive &&
      promoConfig.thresholdAmount > 0 &&
      promoConfig.discountPercent > 0
    ) {
      items.push(
        `¡Superando los ${money(promoConfig.thresholdAmount)} obtenés ${promoConfig.discountPercent}% OFF automático!`,
      );
    }

    if (storeConfig.envioDomicilioHabilitado && storeConfig.envioGratisDesde > 0) {
      items.push(
        `Envío gratis en Concepción del Uruguay en compras desde ${money(storeConfig.envioGratisDesde)}`,
      );
    }

    if (storeConfig.home?.avisoBarraSuperior?.trim()) {
      items.push(storeConfig.home.avisoBarraSuperior.trim());
    }

    return items;
  }, [promoConfig, storeConfig]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (messages.length <= 1) return;
    let swapTimeout: ReturnType<typeof setTimeout> | undefined;

    const timer = setInterval(() => {
      setVisible(false);
      swapTimeout = setTimeout(() => {
        setActiveIndex((prev) => (prev + 1) % messages.length);
        setVisible(true);
      }, FADE_TRANSITION_MS);
    }, ROTATION_INTERVAL_MS);

    return () => {
      clearInterval(timer);
      if (swapTimeout) clearTimeout(swapTimeout);
    };
  }, [messages.length]);

  if (messages.length === 0) return null;

  const currentMessage = messages[activeIndex % messages.length];

  return (
    <div className="bg-brand-cyan text-white h-9 sm:h-10 px-4 text-center text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 tracking-normal overflow-hidden">
      <Truck className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
      <span
        className={`transition-opacity duration-300 leading-none truncate max-w-full ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      >
        {currentMessage}
      </span>
    </div>
  );
}
