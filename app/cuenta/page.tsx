"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  User,
  Package,
  LogOut,
  ShoppingCart,
  ChevronDown,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";
import {
  useAdminCatalog,
  OrderStatusBadge,
  CustomerType,
  AdminOrder,
} from "@/frontend/context/AdminCatalogContext";
import { useCart } from "@/frontend/context/CartContext";
import { GUEST_CHECKOUT_STORAGE_KEY, money } from "@/frontend/utils/store";
import {
  DATA_SOURCE,
  DEFAULT_PRODUCT_PLACEHOLDER,
  mapAdminProductToStoreProduct,
  mapStoreProductToCartProduct,
} from "@/frontend/services/storeData";
import { fetchMyOrdersApi } from "@/frontend/services/adminApi";

const CUSTOMER_PROFILE_STORAGE_KEY = "higiene_uruguay_customer_profile";

interface StoredProfile {
  name: string;
  phone: string;
  email: string;
  address: string;
  tipoCliente: CustomerType;
  razonSocial: string;
  cuit: string;
}

function readStoredProfile(): Partial<StoredProfile> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CUSTOMER_PROFILE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function MiCuentaContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, status } = useSession();
  const {
    pedidos,
    productos,
    rubros,
    subrubros,
    marcas,
    descuentos,
    storeConfig,
    upsertStoreCustomer,
  } = useAdminCatalog();
  const { addItem, promoConfig } = useCart();

  const initialTab = searchParams.get("tab") === "pedidos" ? "pedidos" : "datos";
  const [activeTab, setActiveTab] = useState<"datos" | "pedidos">(initialTab);

  const sessionUser = session?.user as
    { name?: string | null; email?: string | null; phone?: string | null } | undefined;
  const isLoading = status === "loading";
  const isAuthenticated = status === "authenticated" && Boolean(sessionUser);

  const storedProfile = useMemo(() => readStoredProfile(), []);

  const [name, setName] = useState(storedProfile.name || "");
  const [phone, setPhone] = useState(storedProfile.phone || "");
  const [email, setEmail] = useState(storedProfile.email || "");
  const [address, setAddress] = useState(storedProfile.address || "");
  const [tipoCliente, setTipoCliente] = useState<CustomerType>(
    storedProfile.tipoCliente === "Empresa" ? "Empresa" : "Particular",
  );
  const [razonSocial, setRazonSocial] = useState(storedProfile.razonSocial || "");
  const [cuit, setCuit] = useState(storedProfile.cuit || "");
  const [savedNotice, setSavedNotice] = useState(false);

  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [apiOrders, setApiOrders] = useState<AdminOrder[]>([]);

  useEffect(() => {
    if (DATA_SOURCE !== "api" || !isAuthenticated) return;
    let cancelled = false;
    fetchMyOrdersApi()
      .then((orders) => {
        if (!cancelled) setApiOrders(orders);
      })
      .catch((err) => {
        console.error("Error cargando pedidos del usuario:", err);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const effectiveName = name || sessionUser?.name || "";
  const effectiveEmail = email || sessionUser?.email || "";
  const effectivePhone = phone || sessionUser?.phone || "";

  const myOrders = useMemo(() => {
    if (DATA_SOURCE === "api") {
      return apiOrders;
    }
    const normalizedEmail = effectiveEmail.trim().toLowerCase();
    const normalizedPhone = effectivePhone.replace(/\D/g, "");
    return pedidos.filter(
      (ord) =>
        (normalizedEmail && (ord.clienteEmail || "").toLowerCase() === normalizedEmail) ||
        (normalizedPhone && ord.clienteTelefono.replace(/\D/g, "") === normalizedPhone),
    );
  }, [apiOrders, pedidos, effectiveEmail, effectivePhone]);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const profile: StoredProfile = {
      name: effectiveName.trim(),
      phone: effectivePhone.trim(),
      email: effectiveEmail.trim(),
      address: address.trim(),
      tipoCliente,
      razonSocial: tipoCliente === "Empresa" ? razonSocial.trim() : "",
      cuit: tipoCliente === "Empresa" ? cuit.trim() : "",
    };

    try {
      localStorage.setItem(CUSTOMER_PROFILE_STORAGE_KEY, JSON.stringify(profile));
      localStorage.setItem(
        GUEST_CHECKOUT_STORAGE_KEY,
        JSON.stringify({
          customerName: profile.name,
          phone: profile.phone,
          email: profile.email,
          address: profile.address,
          cornerStreet: "",
        }),
      );
    } catch {
      // ignore storage errors
    }

    // Reflejar datos en Clientes del panel (/admin/clientes)
    upsertStoreCustomer({
      nombre: profile.name || "Cliente",
      telefono: profile.phone,
      email: profile.email,
      direccion: profile.address,
      tipoCliente: profile.tipoCliente,
      razonSocial: profile.razonSocial || undefined,
      cuit: profile.cuit || undefined,
      tieneCuenta: true,
    });

    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleReorder = (order: AdminOrder) => {
    for (const item of order.items) {
      const adminProd = productos.find((p) => p.id === item.productId);
      if (adminProd) {
        const storeProd = mapAdminProductToStoreProduct(
          adminProd,
          rubros,
          subrubros,
          marcas,
          descuentos,
          storeConfig,
          promoConfig,
        );
        addItem(mapStoreProductToCartProduct(storeProd), item.cantidad);
      } else {
        addItem(
          {
            id: item.productId,
            slug: item.productId,
            name: item.nombre,
            description: "",
            price: item.precioUnitario,
            categoryId: "otros",
            images: [DEFAULT_PRODUCT_PLACEHOLDER],
            inStock: true,
            badges: item.esSuelto ? ["Suelto"] : [],
            isBulk: Boolean(item.esSuelto),
            bulkPresentation: item.presentacion,
            requiresStockInquiry: Boolean(item.esSuelto),
          },
          item.cantidad,
        );
      }
    }
    router.push("/carrito");
  };

  const handleDeleteAccount = () => {
    try {
      localStorage.removeItem(CUSTOMER_PROFILE_STORAGE_KEY);
      localStorage.removeItem(GUEST_CHECKOUT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setShowDeleteConfirm(false);
    signOut({ callbackUrl: "/" });
  };

  if (isLoading) {
    return (
      <div className="py-16 text-center">
        <div className="inline-block h-7 w-7 animate-spin rounded-full border-4 border-[#06b6d4] border-r-transparent" />
        <p className="mt-3 text-sm text-slate-500">Cargando tu cuenta...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-xl border border-slate-200 p-6 sm:p-10 text-center space-y-6">
        <div className="w-14 h-14 mx-auto rounded-full bg-cyan-50 border border-cyan-100 text-[#0891b2] flex items-center justify-center">
          <User className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold text-[#0f172a]">Mi cuenta</h1>
          <p className="text-sm text-slate-600">
            Podés comprar sin cuenta cuando quieras. Si creás una cuenta, guardás tus datos una sola
            vez y podés ver el estado de tus pedidos.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/login"
            className="flex-1 py-2.5 px-5 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] text-white font-semibold text-sm transition-colors"
          >
            Ingresar
          </Link>
          <Link
            href="/registro"
            className="flex-1 py-2.5 px-5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0f172a] font-semibold text-sm transition-colors"
          >
            Crear cuenta
          </Link>
        </div>

        <div className="pt-2">
          <Link href="/catalogo" className="text-xs font-medium text-[#0891b2] hover:underline">
            Seguir comprando como invitado
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0f172a]">
            Hola, {(effectiveName || "Cliente").split(" ")[0]}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">{effectiveEmail}</p>
        </div>

        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/" })}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Salir</span>
        </button>
      </div>

      {/* Pestañas: Mis datos / Mis pedidos */}
      <div className="flex items-center gap-6 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab("datos")}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === "datos"
              ? "border-[#06b6d4] text-[#0f172a]"
              : "border-transparent text-slate-500 hover:text-[#0f172a]"
          }`}
        >
          Mis datos
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("pedidos")}
          className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === "pedidos"
              ? "border-[#06b6d4] text-[#0f172a]"
              : "border-transparent text-slate-500 hover:text-[#0f172a]"
          }`}
        >
          Mis pedidos ({myOrders.length})
        </button>
      </div>

      {activeTab === "datos" ? (
        <div className="space-y-6 max-w-2xl">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5"
          >
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#0f172a]">Datos personales y entrega</h2>
              <p className="text-xs text-slate-500">
                Se precargan automáticamente en tus pedidos y cotizaciones mayoristas.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nombre y apellido
                </label>
                <input
                  type="text"
                  value={effectiveName}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Teléfono / WhatsApp
                </label>
                <input
                  type="tel"
                  value={effectivePhone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Correo</label>
                <input
                  type="email"
                  value={effectiveEmail}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Dirección principal
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Calle y altura, Concepción del Uruguay"
                  className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                />
              </div>

              <div className="sm:col-span-2 pt-2 border-t border-slate-100">
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tipo de cliente (opcional)
                </label>
                <div className="inline-flex rounded-md border border-slate-300 overflow-hidden">
                  {(["Particular", "Empresa"] as const).map((tipo) => (
                    <button
                      key={tipo}
                      type="button"
                      onClick={() => setTipoCliente(tipo)}
                      className={`px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                        tipoCliente === tipo
                          ? "bg-[#0f172a] text-white"
                          : "bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {tipo}
                    </button>
                  ))}
                </div>
              </div>

              {tipoCliente === "Empresa" && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Razón social (opcional)
                    </label>
                    <input
                      type="text"
                      value={razonSocial}
                      onChange={(e) => setRazonSocial(e.target.value)}
                      className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                    />
                  </div>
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
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="submit"
                className="px-5 py-2.5 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Guardar datos
              </button>

              {savedNotice && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="w-4 h-4" />
                  Datos guardados
                </span>
              )}
            </div>
          </form>

          {/* Eliminar cuenta */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#0f172a]">Eliminar cuenta</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Eliminá tus datos guardados y cerrá sesión de forma permanente.
              </p>
            </div>
            {!showDeleteConfirm ? (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar mi cuenta</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-3 py-1.5 rounded-md border border-slate-300 text-xs font-medium text-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleDeleteAccount}
                  className="px-3 py-1.5 rounded-md bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Confirmar eliminación
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {myOrders.length > 0 ? (
            myOrders.map((order) => {
              const isExpanded = expandedOrderId === order.id;
              return (
                <div
                  key={order.id}
                  className="bg-white border border-slate-200 rounded-lg overflow-hidden"
                >
                  <div className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#0f172a]">
                          Pedido #{order.numero}
                        </span>
                        <OrderStatusBadge status={order.estado} />
                      </div>
                      <div className="text-xs text-slate-500">
                        {order.fecha} · {order.modalidadEntrega} · {order.metodoPago}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <span className="text-base font-bold text-[#0f172a]">
                        {money(order.total)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleReorder(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0f172a] hover:bg-[#1e293b] text-white text-xs font-semibold cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>Volver a pedir</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                        className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                        aria-label="Ver detalle del pedido"
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                        />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-4 sm:px-5 pb-4 pt-3 border-t border-slate-100 bg-slate-50/60 space-y-2">
                      {order.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-3 text-xs text-slate-700"
                        >
                          <div>
                            <span className="font-semibold text-[#0f172a]">
                              {item.cantidad}x {item.nombre}
                            </span>
                            {item.presentacion && (
                              <span className="text-slate-500"> ({item.presentacion})</span>
                            )}
                            {item.esSuelto && (
                              <span className="ml-1.5 text-amber-800 font-medium">· Suelto</span>
                            )}
                          </div>
                          <span className="font-medium text-[#0f172a]">
                            {money(item.precioUnitario * item.cantidad)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
              <Package className="w-9 h-9 text-slate-300 mx-auto" />
              <h2 className="text-base font-semibold text-[#0f172a]">
                Todavía no tenés pedidos registrados
              </h2>
              <p className="text-sm text-slate-500">
                Cuando confirmes un pedido desde el carrito, lo vas a poder seguir desde acá.
              </p>
              <Link
                href="/catalogo"
                className="inline-block mt-2 px-4 py-2 rounded-lg bg-[#0f172a] text-white text-sm font-semibold"
              >
                Ir al catálogo
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function MiCuentaPage() {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />
      <main className="flex-1 container mx-auto max-w-5xl px-4 py-6 sm:py-10">
        <Breadcrumbs
          items={[{ label: "Inicio", href: "/" }, { label: "Mi Cuenta" }]}
          className="mb-6"
        />
        <Suspense
          fallback={<div className="py-16 text-center text-sm text-slate-500">Cargando...</div>}
        >
          <MiCuentaContent />
        </Suspense>
      </main>
      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
