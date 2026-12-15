"use client";

import React, { useEffect, useState } from "react";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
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
      <svg className="h-6 w-6 fill-current" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12.012 2C6.486 2 2 6.486 2 12.012c0 1.764.462 3.486 1.326 5L2 22l5.127-1.309A9.972 9.972 0 0 0 12.012 22c5.526 0 10.012-4.486 10.012-10.012C22.024 6.486 17.538 2 12.012 2zm.006 18.397c-1.492 0-2.953-.396-4.237-1.157l-.304-.18-3.14.802.817-3.056-.196-.312A8.347 8.347 0 0 1 3.654 12c0-4.606 3.748-8.354 8.364-8.354 4.615 0 8.363 3.748 8.363 8.354 0 4.607-3.748 8.355-8.363 8.355l-.006.042zm4.595-6.284c-.251-.126-1.492-.738-1.724-.823-.232-.084-.402-.126-.571.126-.169.252-.65.823-.798.992-.148.169-.296.19-.547.064-.251-.126-1.066-.393-2.03-1.254-.75-.67-1.256-1.5-1.404-1.752-.148-.252-.016-.388.11-.514.113-.113.251-.295.377-.442.126-.148.169-.253.252-.422.084-.169.042-.317-.021-.443-.064-.127-.571-1.378-.782-1.888-.206-.497-.417-.43-.571-.437-.148-.007-.318-.007-.487-.007-.17 0-.444.064-.676.317-.233.253-.889.866-.889 2.112 0 1.246.91 2.45 1.037 2.62.127.169 1.787 2.727 4.331 3.824 2.052.887 2.45.711 2.915.669.465-.042 1.492-.612 1.703-1.203.211-.591.211-1.097.148-1.203-.064-.106-.233-.169-.485-.295z" />
      </svg>
    </a>
  );
}
