"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import { Search, Plus, Minus, Trash2, Copy, Check, RefreshCw, Info, Package } from "lucide-react";
import { WhatsAppIcon } from "@/frontend/components/ui/WhatsAppIcon";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { DEFAULT_PRODUCT_PLACEHOLDER, sanitizeImageUrl } from "@/frontend/services/storeData";
import { toSafeImageSrc } from "@/frontend/utils/safeUrl";
import {
  GUEST_CHECKOUT_STORAGE_KEY,
  STORE,
  WHOLESALE_LIST_STORAGE_KEY,
} from "@/frontend/utils/store";

interface WholesaleListItem {
  productId: string;
  name: string;
  presentation: string;
  image: string;
  isBulk: boolean;
  quantity: number;
}

const CUSTOMER_PROFILE_STORAGE_KEY = "higiene_uruguay_customer_profile";

function readInitialList(): WholesaleListItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(WHOLESALE_LIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readSavedContact(): {
  name?: string;
  company?: string;
  cuit?: string;
  phone?: string;
  address?: string;
} {
  if (typeof window === "undefined") return {};
  try {
    const profileRaw = localStorage.getItem(CUSTOMER_PROFILE_STORAGE_KEY);
    if (profileRaw) {
      const p = JSON.parse(profileRaw);
      return {
        name: p.name || "",
        company: p.razonSocial || "",
        cuit: p.cuit || "",
        phone: p.phone || "",
        address: p.address || "",
      };
    }
    const guestRaw = localStorage.getItem(GUEST_CHECKOUT_STORAGE_KEY);
    if (guestRaw) {
      const g = JSON.parse(guestRaw);
      return {
        name: g.customerName || "",
        phone: g.phone || "",
        address: g.address || "",
      };
    }
  } catch {
    // ignore storage errors
  }
  return {};
}

export default function MayoristasPage() {
  const { data: session } = useSession();
  const { productos, storeConfig } = useAdminCatalog();

  const [listItems, setListItems] = useState<WholesaleListItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);

  const savedContact = useMemo(() => readSavedContact(), []);
  const sessionUser = session?.user as
    { name?: string | null; phone?: string | null; email?: string | null } | undefined;

  const [contactName, setContactName] = useState(savedContact.name || "");
  const [company, setCompany] = useState(savedContact.company || "");
  const [cuit, setCuit] = useState(savedContact.cuit || "");
  const [phone, setPhone] = useState(savedContact.phone || "");
  const [address, setAddress] = useState(savedContact.address || "");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string; list?: string }>({});

  const [sentInquiry, setSentInquiry] = useState<{
    whatsappUrl: string;
    whatsappMessage: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // Hidratar lista guardada en el navegador
  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      setListItems(readInitialList());
      setHydrated(true);
    });
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Persistir lista ante cada cambio
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WHOLESALE_LIST_STORAGE_KEY, JSON.stringify(listItems));
    } catch {
      // ignore storage errors
    }
  }, [listItems, hydrated]);

  const effectiveName = contactName || sessionUser?.name || "";
  const effectivePhone = phone || sessionUser?.phone || "";

  // Productos consultables: incluye productos sin stock (es solo consulta)
  const searchableProducts = useMemo(() => productos.filter((p) => p.activo), [productos]);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return searchableProducts.slice(0, 6);
    return searchableProducts
      .filter(
        (p) =>
          p.nombre.toLowerCase().includes(q) ||
          (p.presentacion || "").toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q),
      )
      .slice(0, 8);
  }, [searchableProducts, searchQuery]);

  const handleAddProduct = (prod: (typeof searchableProducts)[number]) => {
    const img = sanitizeImageUrl(prod.imagenes?.[0]) || DEFAULT_PRODUCT_PLACEHOLDER;
    setListItems((prev) => {
      const exists = prev.find((i) => i.productId === prod.id);
      if (exists) {
        return prev.map((i) => (i.productId === prod.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          productId: prod.id,
          name: prod.nombre,
          presentation: prod.presentacion || "",
          image: img,
          isBulk: Boolean(prod.esSuelto),
          quantity: 1,
        },
      ];
    });
    setSearchQuery("");
    setShowSuggestions(false);
    setErrors((prev) => ({ ...prev, list: undefined }));
  };

  const handleUpdateQty = (productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setListItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setListItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity: nextQty } : i)),
    );
  };

  const handleRemoveItem = (productId: string) => {
    setListItems((prev) => prev.filter((i) => i.productId !== productId));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; phone?: string; list?: string } = {};

    if (listItems.length === 0) {
      nextErrors.list = "Agregá al menos un producto a la lista para consultar.";
    }
    if (!effectiveName.trim()) {
      nextErrors.name = "Ingresá tu nombre y apellido.";
    }
    if (!effectivePhone.trim() || effectivePhone.replace(/\D/g, "").length < 7) {
      nextErrors.phone = "Ingresá un teléfono o WhatsApp válido.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});

    const lines: string[] = [
      `📋 *Consulta de precio mayorista*`,
      `----------------------------------------`,
      `👤 *Contacto:* ${effectiveName.trim()}`,
      `📱 *Teléfono/WhatsApp:* ${effectivePhone.trim()}`,
    ];

    if (company.trim()) {
      lines.push(`🏢 *Institución / Empresa:* ${company.trim()}`);
    }
    if (cuit.trim()) {
      lines.push(`🧾 *CUIT:* ${cuit.trim()}`);
    }
    if (address.trim()) {
      lines.push(`📍 *Localidad / Dirección:* ${address.trim()}`);
    }

    lines.push(`----------------------------------------`);
    lines.push(`📦 *LISTA DE PRODUCTOS:*`);

    listItems.forEach((item) => {
      const pres = item.presentation ? ` (${item.presentation})` : "";
      const bulkTag = item.isBulk ? " [Suelto: confirmar disponibilidad]" : "";
      lines.push(`• *${item.quantity}x* ${item.name}${pres}${bulkTag}`);
    });

    if (notes.trim()) {
      lines.push(`----------------------------------------`);
      lines.push(`📝 *Notas:* ${notes.trim()}`);
    }

    const message = lines.join("\n");
    const waPhone = (storeConfig.whatsapp || STORE.whatsapp).replace(/\D/g, "");
    const url = `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;

    setSentInquiry({ whatsappUrl: url, whatsappMessage: message });
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCopy = async () => {
    if (!sentInquiry) return;
    try {
      await navigator.clipboard.writeText(sentInquiry.whatsappMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 container mx-auto max-w-6xl px-4 py-6 sm:py-10 space-y-6">
        <Breadcrumbs items={[{ label: "Inicio", href: "/" }, { label: "Cotización Mayorista" }]} />
        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0f172a] tracking-tight">
            Cotización mayorista
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Armá tu lista de productos y cantidades para clubes, comercios, consorcios o
            instituciones y enviala por WhatsApp.
          </p>
        </div>

        {/* Aviso visible sin precios */}
        <div className="p-3.5 rounded-lg bg-cyan-50 border border-cyan-200 text-sm text-[#0f172a] flex items-center gap-2.5">
          <Info className="w-4 h-4 text-[#0891b2] shrink-0" />
          <span className="font-medium">Los precios por mayor te los informamos por WhatsApp.</span>
        </div>

        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          {/* Izquierda: Buscador con autocompletado y lista */}
          <div className="lg:col-span-7 space-y-4">
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <h2 className="text-sm font-semibold text-[#0f172a]">1. Buscá y agregá productos</h2>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 180)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder="Escribí el nombre o código de un producto..."
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                />

                {showSuggestions && suggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-lg shadow-lg max-h-72 overflow-y-auto no-scrollbar divide-y divide-slate-100">
                    {suggestions.map((prod) => (
                      <button
                        key={prod.id}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleAddProduct(prod);
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-center gap-3 transition-colors cursor-pointer"
                      >
                        <div className="w-10 h-10 rounded bg-slate-50 border border-slate-200 p-1 shrink-0 flex items-center justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={toSafeImageSrc(
                              sanitizeImageUrl(prod.imagenes?.[0]),
                              DEFAULT_PRODUCT_PLACEHOLDER,
                            )}
                            alt={prod.nombre}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-medium text-[#0f172a] truncate">
                            {prod.nombre}
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-2">
                            {prod.presentacion && <span>{prod.presentacion}</span>}
                            {prod.esSuelto && (
                              <span className="text-amber-800 font-medium">· Suelto</span>
                            )}
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-[#0891b2] shrink-0">
                          + Agregar
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {errors.list && <p className="text-xs text-red-600">{errors.list}</p>}

              {/* Lista de productos seleccionados (tarjetas en celular, filas en escritorio) */}
              {listItems.length > 0 ? (
                <div className="space-y-2.5 sm:space-y-0 sm:divide-y sm:divide-slate-100 sm:border sm:border-slate-200 sm:rounded-lg overflow-hidden">
                  {listItems.map((item) => (
                    <div
                      key={item.productId}
                      className="p-3.5 rounded-lg sm:rounded-none border border-slate-200 sm:border-0 bg-slate-50/60 sm:bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-md bg-white border border-slate-200 p-1 shrink-0 flex items-center justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={toSafeImageSrc(item.image, DEFAULT_PRODUCT_PLACEHOLDER)}
                            alt={item.name}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-[#0f172a] leading-snug">
                            {item.name}
                          </div>
                          {item.presentation && (
                            <div className="text-xs text-slate-500">{item.presentation}</div>
                          )}
                          {item.isBulk && (
                            <div className="text-[11px] font-medium text-amber-800 mt-0.5">
                              Suelto · confirmar disponibilidad
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/80">
                        <div className="flex items-center gap-1.5 border border-slate-300 bg-white rounded-md p-0.5">
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(item.productId, item.quantity - 1)}
                            className="p-1.5 text-slate-600 hover:text-[#0f172a] cursor-pointer"
                            aria-label="Restar cantidad"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-sm font-semibold text-[#0f172a]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQty(item.productId, item.quantity + 1)}
                            className="p-1.5 text-slate-600 hover:text-[#0f172a] cursor-pointer"
                            aria-label="Sumar cantidad"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.productId)}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label="Quitar producto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="border border-dashed border-slate-300 rounded-lg p-8 text-center space-y-2">
                  <Package className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-medium text-slate-700">
                    Tu lista de cotización está vacía
                  </p>
                  <p className="text-xs text-slate-500">
                    Usá el buscador de arriba para agregar los productos que querés cotizar.
                  </p>
                </div>
              )}
            </section>
          </div>

          {/* Derecha: Datos de contacto y envío a WhatsApp */}
          <div className="lg:col-span-5 space-y-4">
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <h2 className="text-sm font-semibold text-[#0f172a] border-b border-slate-100 pb-3">
                2. Datos de contacto
              </h2>

              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Nombre y apellido *
                  </label>
                  <input
                    type="text"
                    value={effectiveName}
                    onChange={(e) => {
                      setContactName(e.target.value);
                      setErrors((prev) => ({ ...prev, name: undefined }));
                    }}
                    placeholder="Ej: Carlos Benítez"
                    className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                  />
                  {errors.name && <p className="text-xs text-red-600 mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Institución o empresa (opcional)
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Ej: Club Atlético Regatas"
                    className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      CUIT (opcional)
                    </label>
                    <input
                      type="text"
                      value={cuit}
                      onChange={(e) => setCuit(e.target.value)}
                      placeholder="30-12345678-9"
                      className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Teléfono / WhatsApp *
                    </label>
                    <input
                      type="tel"
                      value={effectivePhone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        setErrors((prev) => ({ ...prev, phone: undefined }));
                      }}
                      placeholder="3442 15-123456"
                      className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                    />
                    {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Localidad o dirección de entrega (opcional)
                  </label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Concepción del Uruguay"
                    className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Notas (opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Frecuencia de compra, aclaraciones..."
                    className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <WhatsAppIcon className="w-4 h-4" />
                <span>Consultar por WhatsApp</span>
              </button>

              {sentInquiry && (
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
                  <p className="text-xs font-medium text-slate-600">
                    ¿No se abrió WhatsApp? Podés reintentar o copiar el mensaje:
                  </p>
                  <div className="flex gap-2">
                    <a
                      href={sentInquiry.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#0f172a] hover:bg-[#1e293b] text-white text-xs font-semibold"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Reintentar</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md border border-slate-300 bg-white hover:bg-slate-100 text-[#0f172a] text-xs font-semibold cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Copiado</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copiar mensaje</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </form>
      </main>

      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
