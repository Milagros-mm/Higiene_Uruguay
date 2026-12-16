"use client";

import React from "react";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { WhatsAppIcon } from "@/frontend/components/ui/WhatsAppIcon";
import { STORE } from "@/frontend/utils/store";

interface WhatsAppFloatingBtnProps {
  productName?: string;
}

export function WhatsAppFloatingBtn({ productName }: WhatsAppFloatingBtnProps) {
  const { storeConfig } = useAdminCatalog();

  const phone = (storeConfig.whatsapp || STORE.whatsapp).replace(/\D/g, "");
  const text = productName
    ? `Hola, quería consultar por ${productName}`
    : "Hola, quería consultar por productos de la tienda";

  return (
    <a
      href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-5 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-[#25D366] focus:ring-offset-2"
      aria-label="Consultar por WhatsApp"
    >
      <WhatsAppIcon className="h-7 w-7" />
    </a>
  );
}
