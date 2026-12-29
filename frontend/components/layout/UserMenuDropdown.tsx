"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import { User, LogOut, Package, ChevronDown, LayoutDashboard } from "lucide-react";
import { isAdminRole } from "@/backend/auth/roles";

export function UserMenuDropdown() {
  const { data: session, status } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const user = session?.user;
  const isAuthenticated = status === "authenticated" && Boolean(user);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (!isAuthenticated) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-[#0f172a] hover:bg-slate-100 transition-colors"
      >
        <User className="h-4 w-4 text-slate-600" />
        <span>Ingresar</span>
      </Link>
    );
  }

  const firstName = (user?.name || "Cliente").trim().split(" ")[0];
  const isAdmin = isAdminRole((user as { role?: string } | undefined)?.role);

  return (
    <div ref={dropdownRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-[#0f172a] hover:bg-slate-100 transition-colors cursor-pointer"
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        <User className="h-4 w-4 text-[#0891b2]" />
        <span className="max-w-[130px] truncate">Hola, {firstName}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-1.5 z-[60] w-52 rounded-lg bg-white shadow-lg border border-slate-200 p-1.5 text-slate-800"
        >
          {isAdmin && (
            <>
              <Link
                href="/admin"
                role="menuitem"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-sm font-semibold text-[#0e7490] bg-cyan-50/70 hover:bg-cyan-100/70 rounded-md transition-colors"
              >
                <LayoutDashboard className="w-4 h-4 text-[#0891b2]" />
                <span>Panel admin</span>
              </Link>
              <div className="my-1 border-t border-slate-100" />
            </>
          )}

          <Link
            href="/cuenta"
            role="menuitem"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-700 hover:text-[#0f172a] hover:bg-slate-50 rounded-md transition-colors"
          >
            <User className="w-4 h-4 text-slate-500" />
            <span>Mis datos</span>
          </Link>

          <Link
            href="/cuenta?tab=pedidos"
            role="menuitem"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-700 hover:text-[#0f172a] hover:bg-slate-50 rounded-md transition-colors"
          >
            <Package className="w-4 h-4 text-slate-500" />
            <span>Mis pedidos</span>
          </Link>

          <div className="my-1 border-t border-slate-100" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setIsOpen(false);
              signOut({ callbackUrl: "/" });
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors text-left cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Salir</span>
          </button>
        </div>
      )}
    </div>
  );
}
