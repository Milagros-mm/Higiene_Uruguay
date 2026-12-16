"use client";

import React, { useEffect, useState } from "react";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { WhatsAppIcon } from "@/frontend/components/ui/WhatsAppIcon";
import { STORE } from "@/frontend/utils/store";

interface WhatsAppFloatingBtnProps {
  productName?: string;
}

export function WhatsAppFloatingBtn({ productName }: WhatsAppFloatingBtnProps) {
  const { storeConfig } = useAdminCatalog();
  const [hiddenByDrawer, setHiddenByDrawer] = useState(false);

  useEffect(() => {
    const handleToggle = (e: Event) => {
      const custom = e as CustomEvent<{ open?: boolean }>;
      setHiddenByDrawer(Boolean(custom.detail?.open));
    };
    window.addEventListener("nav-drawer-toggle", handleToggle);
    return () => window.removeEventListener("nav-drawer-toggle", handleToggle);
  }, []);

  if (hiddenByDrawer) return null;

  const phone = (storeConfig.whatsapp || STORE.whatsapp).replace(/\D/g, "");
  const text = productName
    ? `Hola, quería consultar por ${productName}`
    : "Hola, quería consultar por productos de la tienda";

  return (
    <a
      href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="fixed bottom-5 right-5 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md transition-transform hover:scale-105 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-[#25D366] focus:ring-offset-2"
      aria-label="Consultar por WhatsApp"
    >
      <WhatsAppIcon className="h-6 w-6" />
    </a>
  );
}
