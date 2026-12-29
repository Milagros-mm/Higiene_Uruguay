"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, Store } from "lucide-react";
import { AdminSidebar } from "@/frontend/components/admin/AdminSidebar";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex h-screen bg-[#f8fafc] overflow-hidden font-sans text-[#0f172a]">
      <AdminSidebar isOpenMobile={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Barra superior solo en móvil para abrir el menú y volver a la tienda */}
        <header className="lg:hidden h-14 bg-[#0f172a] text-white px-4 flex items-center justify-between gap-3 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-md text-slate-300 hover:text-white hover:bg-[#1e293b] transition-colors"
              aria-label="Abrir menú"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-semibold text-sm truncate">Higiene Uruguay</span>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-cyan-300 hover:text-white text-xs font-medium transition-colors shrink-0"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Ver tienda</span>
          </Link>
        </header>

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
