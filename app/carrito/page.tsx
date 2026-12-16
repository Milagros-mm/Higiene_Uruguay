"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  Copy,
  Check,
  RefreshCw,
  Truck,
  Store,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";
import { WhatsAppIcon } from "@/frontend/components/ui/WhatsAppIcon";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";
import { useCart } from "@/frontend/context/CartContext";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import { toSafeImageSrc } from "@/frontend/utils/safeUrl";
import {
  money,
  calculateTransferPrice,
  buildWhatsAppOrderMessage,
  getWhatsAppOrderUrl,
  GUEST_CHECKOUT_STORAGE_KEY,
} from "@/frontend/utils/store";
import { DEFAULT_PRODUCT_PLACEHOLDER, sanitizeImageUrl } from "@/frontend/services/storeData";
import { computeCartTotals } from "@/frontend/utils/cartTotals";
import type { CheckoutFormData } from "@/types";

interface SavedGuestData {
  customerName: string;
  phone: string;
  email: string;
  address: string;
  cornerStreet: string;
}

function readSavedGuestData(): Partial<SavedGuestData> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(GUEST_CHECKOUT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function CarritoCheckoutPage() {
  const { data: session } = useSession();
  const {
    items,
    totalItems,
    grossSubtotal,
    productDiscountTotal,
    subtotal,
    discountedSubtotal,
    promoProgress,
    promoConfig,
    hasInquiryItems,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();
  const { storeConfig, registerStoreOrder } = useAdminCatalog();
  const safeEmptyLogoUrl = storeConfig.logoUrl ? toSafeImageSrc(storeConfig.logoUrl, "") : "";

  const savedGuest = useMemo(() => readSavedGuestData(), []);

  const enabledPaymentMethods = useMemo(() => {
    const list = storeConfig.mediosPago.filter((m) => m.habilitado);
    return list.length > 0
      ? list
      : [
          { id: "efectivo", nombre: "Efectivo", habilitado: true },
          { id: "transferencia", nombre: "Transferencia bancaria", habilitado: true },
        ];
  }, [storeConfig.mediosPago]);

  const defaultDelivery: "PICKUP" | "DELIVERY" = storeConfig.retiroLocalHabilitado
    ? "PICKUP"
    : "DELIVERY";

  const [customerName, setCustomerName] = useState<string>(savedGuest.customerName || "");
  const [phone, setPhone] = useState<string>(savedGuest.phone || "");
  const [email, setEmail] = useState<string>(savedGuest.email || "");
  const [deliveryType, setDeliveryType] = useState<"PICKUP" | "DELIVERY">(defaultDelivery);
  const [address, setAddress] = useState<string>(savedGuest.address || "");
  const [cornerStreet, setCornerStreet] = useState<string>(savedGuest.cornerStreet || "");
  const [paymentMethodId, setPaymentMethodId] = useState<string>(
    enabledPaymentMethods[0]?.id || "transferencia",
  );
  const [bulkPreference, setBulkPreference] = useState<"Consultar reemplazo" | "Quitar del pedido">(
    "Consultar reemplazo",
  );
  const [notes, setNotes] = useState("");
  const [saveGuestForNextTime, setSaveGuestForNextTime] = useState(false);

  const [errors, setErrors] = useState<{
    customerName?: string;
    phone?: string;
    address?: string;
    submit?: string;
  }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Estado de confirmación tras guardar el pedido
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    whatsappUrl: string;
    whatsappMessage: string;
  } | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

  // Precarga reactiva desde sesión sin setState dentro de useEffect
  const sessionUser = session?.user as
    { name?: string | null; email?: string | null; phone?: string | null } | undefined;
  const effectiveName = customerName || sessionUser?.name || "";
  const effectivePhone = phone || sessionUser?.phone || "";
  const effectiveEmail = email || sessionUser?.email || "";

  // Cálculos de descuentos, envío y transferencia (usando fuente única computeCartTotals)
  const selectedPaymentObj =
    enabledPaymentMethods.find((m) => m.id === paymentMethodId) || enabledPaymentMethods[0];
  const isTransferSelected = selectedPaymentObj?.id === "transferencia";
  const transferPct = storeConfig.descuentoTransferenciaPorcentaje || 0;

  // Respeta regla de descuentos combinados (Opción A: si no acumula, aplica solo sobre ítems sin descuento previo)
  const transferDiscountAmount = useMemo(() => {
    if (!isTransferSelected || transferPct <= 0) return 0;

    if (promoConfig.stackWithProductDiscounts === false) {
      const eligibleSubtotal = items.reduce((acc, item) => {
        const hasItemDisc = Boolean(
          item.product.originalPrice && item.product.originalPrice > item.price,
        );
        return hasItemDisc ? acc : acc + item.totalPrice;
      }, 0);
      const baseAfterPromo = Math.max(0, eligibleSubtotal - promoProgress.discountAmount);
      if (baseAfterPromo <= 0) return 0;
      return baseAfterPromo - calculateTransferPrice(baseAfterPromo, transferPct);
    }

    return discountedSubtotal - calculateTransferPrice(discountedSubtotal, transferPct);
  }, [
    isTransferSelected,
    transferPct,
    promoConfig.stackWithProductDiscounts,
    items,
    promoProgress.discountAmount,
    discountedSubtotal,
  ]);

  const freeShippingThreshold =
    storeConfig.envioDomicilioHabilitado && storeConfig.envioGratisDesde > 0
      ? storeConfig.envioGratisDesde
      : 0;
  const qualifiesFreeShipping =
    freeShippingThreshold > 0 && discountedSubtotal >= freeShippingThreshold;
  const shippingRemaining = Math.max(0, freeShippingThreshold - discountedSubtotal);
  const shippingPct =
    freeShippingThreshold > 0
      ? Math.min(100, Math.round((discountedSubtotal / freeShippingThreshold) * 100))
      : 0;
  const sameProgressThreshold =
    promoProgress.isActive &&
    freeShippingThreshold > 0 &&
    promoProgress.threshold === freeShippingThreshold;

  const shippingCost =
    deliveryType === "DELIVERY" && storeConfig.envioDomicilioHabilitado
      ? qualifiesFreeShipping
        ? 0
        : storeConfig.costoEnvioBase || 0
      : 0;

  const cartTotals = useMemo(
    () =>
      computeCartTotals(items, {
        promoDiscount: promoProgress.discountAmount,
        transferDiscount: transferDiscountAmount,
        shippingCost,
      }),
    [items, promoProgress.discountAmount, transferDiscountAmount, shippingCost],
  );

  const finalTotal = cartTotals.finalTotal;

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || confirmedOrder || items.length === 0) return;

    const nextErrors: { customerName?: string; phone?: string; address?: string; submit?: string } =
      {};
    if (!effectiveName.trim()) {
      nextErrors.customerName = "Ingresá tu nombre y apellido.";
    }
    if (!effectivePhone.trim() || effectivePhone.replace(/\D/g, "").length < 7) {
      nextErrors.phone = "Ingresá un teléfono o WhatsApp válido.";
    }
    if (deliveryType === "DELIVERY" && !address.trim()) {
      nextErrors.address = "Ingresá la dirección de entrega.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      // Guardar datos de invitado para próxima compra si el cliente lo eligió
      if (!sessionUser && saveGuestForNextTime) {
        try {
          localStorage.setItem(
            GUEST_CHECKOUT_STORAGE_KEY,
            JSON.stringify({
              customerName: effectiveName.trim(),
              phone: effectivePhone.trim(),
              email: effectiveEmail.trim(),
              address: address.trim(),
              cornerStreet: cornerStreet.trim(),
            }),
          );
        } catch {
          // ignore storage errors
        }
      }

      // 1. Guardar el pedido como "Pendiente" ANTES de abrir WhatsApp
      const savedOrder = await registerStoreOrder({
        clienteNombre: effectiveName.trim(),
        clienteTelefono: effectivePhone.trim(),
        clienteEmail: effectiveEmail.trim() || undefined,
        tieneCuenta: Boolean(sessionUser),
        modalidadEntrega: deliveryType === "PICKUP" ? "Retiro en local" : "Envío a domicilio",
        direccionEntrega:
          deliveryType === "DELIVERY"
            ? `${address.trim()}${cornerStreet.trim() ? ` (${cornerStreet.trim()})` : ""}`
            : undefined,
        metodoPago: selectedPaymentObj?.nombre || "Efectivo",
        notas: notes.trim() || undefined,
        preferenciaSuelto: hasInquiryItems ? bulkPreference : undefined,
        items: items.map((item) => ({
          productId: item.product.id,
          nombre: item.product.name,
          presentacion: item.selectedUnit || item.product.bulkPresentation,
          cantidad: item.quantity,
          precioUnitario: item.price,
          descuentoAplicado:
            item.product.originalPrice && item.product.originalPrice > item.price
              ? (item.product.originalPrice - item.price) * item.quantity
              : undefined,
          esSuelto: Boolean(item.product.isBulk),
        })),
        subtotal,
        descuentoProductos: productDiscountTotal,
        descuentoCarrito: promoProgress.discountAmount + transferDiscountAmount,
        costoEnvio: shippingCost,
        total: finalTotal,
      });

      const checkoutData: CheckoutFormData = {
        orderNumber: savedOrder.numero,
        customerName: effectiveName.trim(),
        phone: effectivePhone.trim(),
        email: effectiveEmail.trim() || undefined,
        deliveryType,
        address: deliveryType === "DELIVERY" ? address.trim() : undefined,
        cornerStreet: deliveryType === "DELIVERY" ? cornerStreet.trim() : undefined,
        notes: notes.trim() || undefined,
        bulkPreference: hasInquiryItems ? bulkPreference : undefined,
        paymentMethod: isTransferSelected ? "TRANSFERENCIA" : "EFECTIVO",
        paymentMethodLabel: selectedPaymentObj?.nombre,
        productDiscountTotal,
        spendDiscount: promoProgress.discountAmount,
        transferDiscount: transferDiscountAmount,
        transferDiscountPercent: isTransferSelected && transferPct > 0 ? transferPct : undefined,
        shippingCost,
        finalTotal,
        storeAddress: storeConfig.direccion,
        whatsappNumber: storeConfig.whatsapp,
      };

      const whatsappMessage = buildWhatsAppOrderMessage(checkoutData, items, subtotal, false);
      const whatsappUrl = getWhatsAppOrderUrl(checkoutData, items, subtotal);

      setConfirmedOrder({
        orderNumber: savedOrder.numero,
        whatsappUrl,
        whatsappMessage,
      });
      clearCart();

      // 2. Abrir WhatsApp después de guardar el pedido
      window.open(whatsappUrl, "_blank", "noopener,noreferrer");
    } catch (error) {
      setErrors({
        submit:
          error instanceof Error
            ? error.message
            : "No se pudo registrar el pedido. Intentá nuevamente.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!confirmedOrder) return;
    try {
      await navigator.clipboard.writeText(confirmedOrder.whatsappMessage);
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 container mx-auto max-w-6xl px-4 py-6 sm:py-10">
        <Breadcrumbs
          items={[{ label: "Inicio", href: "/" }, { label: "Carrito" }]}
          className="mb-6"
        />
        {confirmedOrder ? (
          <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-center space-y-5 shadow-xs">
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto text-emerald-600">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-1.5">
              <h1 className="font-display text-2xl font-bold text-[#0f172a]">
                Pedido #{confirmedOrder.orderNumber} enviado
              </h1>
              <p className="text-sm text-slate-600">
                Te vamos a contactar por WhatsApp para confirmar entrega y pago.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-left space-y-3">
              <p className="text-xs font-medium text-slate-600">
                ¿No se abrió WhatsApp automáticamente?
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href={confirmedOrder.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-white text-sm font-semibold transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Reintentar</span>
                </a>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0f172a] text-sm font-semibold transition-colors cursor-pointer"
                >
                  {copiedMessage ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span>Mensaje copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copiar mensaje</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/catalogo"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#0891b2] hover:underline"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver al catálogo</span>
              </Link>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-3xl px-6 py-12 sm:p-14 text-center shadow-xs space-y-5">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-cyan-50/70 border border-cyan-100 flex items-center justify-center p-2.5">
              {safeEmptyLogoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={safeEmptyLogoUrl}
                  alt="Higiene Uruguay"
                  className="w-full h-full object-contain opacity-65"
                />
              ) : (
                <ShoppingBag className="w-8 h-8 text-brand-cyan/60" />
              )}
            </div>
            <div className="space-y-2">
              <h1 className="font-display text-2xl font-bold text-brand-blue">
                Tu carrito está vacío
              </h1>
              <p className="text-sm text-slate-500 max-w-sm mx-auto leading-relaxed">
                Parece que aún no agregaste productos. Explorá nuestro catálogo y encontrá lo que
                necesitás.
              </p>
            </div>
            <Link
              href="/catalogo"
              className="inline-flex items-center justify-center px-7 py-3 rounded-full bg-brand-cyan hover:bg-brand-cyan-dark text-white text-sm font-bold transition-colors shadow-xs"
            >
              Ir al catálogo
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-normal text-[#0f172a]">
                Finalizar pedido
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Revisá tu carrito y completá tus datos para enviar el pedido por WhatsApp.
              </p>
            </div>

            <form
              onSubmit={handleConfirmOrder}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              {/* Columna izquierda: Productos + Datos del pedido */}
              <div className="lg:col-span-7 space-y-6">
                {/* 1. Productos en el carrito */}
                <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                  <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-[#0f172a]">
                      Productos ({items.length} {items.length === 1 ? "ítem" : "ítems"} ·{" "}
                      {totalItems} {totalItems === 1 ? "unidad" : "unidades"})
                    </h2>
                    <Link
                      href="/catalogo"
                      className="text-xs font-medium text-[#0891b2] hover:underline"
                    >
                      Seguir agregando
                    </Link>
                  </div>

                  {/* Barra de progreso unificada si comparten umbral, o separadas si difieren */}
                  {(promoProgress.isActive || freeShippingThreshold > 0) && (
                    <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 space-y-2.5">
                      {sameProgressThreshold ? (
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1">
                            {promoProgress.isReached ? (
                              <span className="font-semibold text-emerald-700">
                                ¡Alcanzaste {promoProgress.discountPercent}% OFF + envío gratis!
                              </span>
                            ) : (
                              <span className="text-slate-600">
                                Te faltan{" "}
                                <strong className="text-[#0f172a]">
                                  {money(promoProgress.remaining)}
                                </strong>{" "}
                                para {promoProgress.discountPercent}% OFF y envío gratis
                              </span>
                            )}
                            <span className="text-[11px] font-semibold text-slate-500">
                              {promoProgress.percentage}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                            <div
                              className={`h-1.5 rounded-full transition-all ${
                                promoProgress.isReached ? "bg-emerald-500" : "bg-[#06b6d4]"
                              }`}
                              style={{ width: `${promoProgress.percentage}%` }}
                            />
                          </div>
                        </div>
                      ) : (
                        <>
                          {promoProgress.isActive && (
                            <div>
                              <div className="flex items-center justify-between text-xs mb-1">
                                {promoProgress.isReached ? (
                                  <span className="font-semibold text-emerald-700">
                                    Alcanzaste {promoProgress.discountPercent}% OFF de promoción del
                                    carrito
                                  </span>
                                ) : (
                                  <span className="text-slate-600">
                                    Te faltan{" "}
                                    <strong className="text-[#0f172a]">
                                      {money(promoProgress.remaining)}
                                    </strong>{" "}
                                    para {promoProgress.discountPercent}% OFF
                                  </span>
                                )}
                                <span className="text-[11px] font-semibold text-slate-500">
                                  {promoProgress.percentage}%
                                </span>
                              </div>
                              <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                <div
                                  className="bg-[#06b6d4] h-1.5 rounded-full transition-all"
                                  style={{ width: `${promoProgress.percentage}%` }}
                                />
                              </div>
                            </div>
                          )}

                          {freeShippingThreshold > 0 && (
                            <div>
                              <div className="flex items-center justify-between text-xs mb-1">
                                {qualifiesFreeShipping ? (
                                  <span className="font-semibold text-emerald-700">
                                    Tenés envío gratis en este pedido
                                  </span>
                                ) : (
                                  <span className="text-slate-600">
                                    Te faltan{" "}
                                    <strong className="text-[#0f172a]">
                                      {money(shippingRemaining)}
                                    </strong>{" "}
                                    para envío gratis
                                  </span>
                                )}
                                <span className="text-[11px] font-semibold text-slate-500">
                                  {shippingPct}%
                                </span>
                              </div>
                              <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                                <div
                                  className="bg-emerald-500 h-1.5 rounded-full transition-all"
                                  style={{ width: `${shippingPct}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  <div className="divide-y divide-slate-100">
                    {items.map((item) => (
                      <div
                        key={`${item.product.id}-${item.selectedUnit}`}
                        className="p-4 sm:px-5 flex items-center gap-3.5"
                      >
                        <div className="w-14 h-14 rounded-md bg-slate-50 border border-slate-200 p-1.5 shrink-0 flex items-center justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={toSafeImageSrc(
                              sanitizeImageUrl(item.product.images?.[0]),
                              DEFAULT_PRODUCT_PLACEHOLDER,
                            )}
                            alt={item.product.name}
                            className="w-full h-full object-contain"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-[#0f172a] leading-snug">
                            {item.product.name}
                          </div>
                          {(item.product.bulkPresentation || item.selectedUnit) && (
                            <div className="text-xs text-slate-500">
                              {item.product.bulkPresentation || item.selectedUnit}
                            </div>
                          )}
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {money(item.price)} c/u
                          </div>
                          {item.product.isBulk && (
                            <div className="text-[11px] font-medium text-amber-800 mt-0.5">
                              Suelto · confirmar disponibilidad
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 border border-slate-200 rounded-md p-0.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.product.id, item.quantity - 1, item.selectedUnit)
                            }
                            className="p-1 text-slate-600 hover:text-[#0f172a] cursor-pointer"
                            aria-label="Quitar uno"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold text-[#0f172a]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateQuantity(item.product.id, item.quantity + 1, item.selectedUnit)
                            }
                            className="p-1 text-slate-600 hover:text-[#0f172a] cursor-pointer"
                            aria-label="Sumar uno"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-right min-w-[74px]">
                          <div className="text-sm font-semibold text-[#0f172a]">
                            {money(item.totalPrice)}
                          </div>
                          {item.product.originalPrice &&
                            item.product.originalPrice > item.price && (
                              <div className="text-[11px] text-slate-400 line-through">
                                {money(item.product.originalPrice * item.quantity)}
                              </div>
                            )}
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.product.id, item.selectedUnit)}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          aria-label="Eliminar producto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                {/* 2. Datos del cliente */}
                <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-sm font-semibold text-[#0f172a]">Tus datos</h2>
                    {!sessionUser && (
                      <Link
                        href="/login"
                        className="text-xs font-medium text-[#0891b2] hover:underline"
                      >
                        ¿Tenés cuenta? Ingresar
                      </Link>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Nombre y apellido *
                      </label>
                      <input
                        type="text"
                        value={effectiveName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          setErrors((prev) => ({ ...prev, customerName: undefined }));
                        }}
                        placeholder="Ej: María Gómez"
                        className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                      />
                      {errors.customerName && (
                        <p className="text-xs text-red-600 mt-1">{errors.customerName}</p>
                      )}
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
                        placeholder="Ej: 3442 15-123456"
                        className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                      />
                      {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Correo electrónico (opcional)
                      </label>
                      <input
                        type="email"
                        value={effectiveEmail}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="tu@correo.com"
                        className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                      />
                    </div>
                  </div>

                  {!sessionUser && (
                    <label className="flex items-center gap-2.5 text-xs text-slate-600 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={saveGuestForNextTime}
                        onChange={(e) => setSaveGuestForNextTime(e.target.checked)}
                        className="rounded border-slate-300 text-[#06b6d4] focus:ring-[#06b6d4]"
                      />
                      <span>Guardar mis datos para la próxima vez</span>
                    </label>
                  )}
                </section>

                {/* 3. Entrega */}
                <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                  <h2 className="text-sm font-semibold text-[#0f172a] border-b border-slate-100 pb-3">
                    Entrega
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {storeConfig.retiroLocalHabilitado && (
                      <button
                        type="button"
                        onClick={() => setDeliveryType("PICKUP")}
                        className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          deliveryType === "PICKUP"
                            ? "border-[#06b6d4] bg-cyan-50/50"
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#0f172a]">
                          <Store className="w-4 h-4 text-[#0891b2]" />
                          <span>Retiro en el local</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Gratis · {storeConfig.direccion}
                        </p>
                      </button>
                    )}

                    {storeConfig.envioDomicilioHabilitado && (
                      <button
                        type="button"
                        onClick={() => setDeliveryType("DELIVERY")}
                        className={`p-3.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          deliveryType === "DELIVERY"
                            ? "border-[#06b6d4] bg-cyan-50/50"
                            : "border-slate-200 hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-center gap-2 text-sm font-semibold text-[#0f172a]">
                          <Truck className="w-4 h-4 text-[#0891b2]" />
                          <span>Envío a cargo del cliente</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {storeConfig.costoEnvioBase > 0
                            ? qualifiesFreeShipping
                              ? "Gratis en este pedido"
                              : `${money(storeConfig.costoEnvioBase)}${
                                  storeConfig.envioGratisDesde > 0
                                    ? ` · Gratis desde ${money(storeConfig.envioGratisDesde)}`
                                    : ""
                                }`
                            : "A coordinar por WhatsApp (el cliente elige quién y cuándo retira)"}
                        </p>
                      </button>
                    )}
                  </div>

                  {deliveryType === "DELIVERY" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Dirección de entrega *
                        </label>
                        <input
                          type="text"
                          value={address}
                          onChange={(e) => {
                            setAddress(e.target.value);
                            setErrors((prev) => ({ ...prev, address: undefined }));
                          }}
                          placeholder="Calle y altura"
                          className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                        />
                        {errors.address && (
                          <p className="text-xs text-red-600 mt-1">{errors.address}</p>
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Entre calles / piso / depto (opcional)
                        </label>
                        <input
                          type="text"
                          value={cornerStreet}
                          onChange={(e) => setCornerStreet(e.target.value)}
                          placeholder="Ej: Entre 9 de Julio y Galarza"
                          className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                        />
                      </div>
                    </div>
                  )}
                </section>

                {/* 4. Medio de pago y notas */}
                <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h2 className="text-sm font-semibold text-[#0f172a]">Medio de pago</h2>
                    {storeConfig.aclaracionPago && (
                      <p className="text-xs text-slate-500 mt-0.5">{storeConfig.aclaracionPago}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    {enabledPaymentMethods.map((medio) => {
                      const selected = paymentMethodId === medio.id;
                      const showTransferBadge = medio.id === "transferencia" && transferPct > 0;
                      return (
                        <button
                          key={medio.id}
                          type="button"
                          onClick={() => setPaymentMethodId(medio.id)}
                          className={`w-full px-3.5 py-2.5 rounded-lg border text-left flex items-center justify-between transition-colors cursor-pointer ${
                            selected
                              ? "border-[#06b6d4] bg-cyan-50/50"
                              : "border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          <span className="text-sm font-medium text-[#0f172a]">{medio.nombre}</span>
                          {showTransferBadge && (
                            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                              -{transferPct}%
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {isTransferSelected &&
                    transferPct > 0 &&
                    transferDiscountAmount === 0 &&
                    promoConfig.stackWithProductDiscounts === false && (
                      <p className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                        El {transferPct}% OFF por transferencia aplica sobre productos sin oferta
                        previa (no se acumula con descuentos ya aplicados).
                      </p>
                    )}

                  {hasInquiryItems && (
                    <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 space-y-2">
                      <div className="flex items-start gap-2 text-xs text-amber-900">
                        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          Tu pedido incluye <strong>productos sueltos</strong>. Su disponibilidad se
                          confirma en el local.
                        </span>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-amber-900 mb-1">
                          Si falta stock de algún suelto:
                        </label>
                        <select
                          value={bulkPreference}
                          onChange={(e) =>
                            setBulkPreference(
                              e.target.value as "Consultar reemplazo" | "Quitar del pedido",
                            )
                          }
                          className="w-full px-3 py-1.5 rounded-md border border-amber-300 bg-white text-xs text-slate-900"
                        >
                          <option value="Consultar reemplazo">
                            Consultar reemplazo por WhatsApp
                          </option>
                          <option value="Quitar del pedido">Quitar del pedido</option>
                        </select>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Notas del pedido (opcional)
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Horario preferido, timbre, aclaraciones..."
                      className="w-full px-3 py-2 rounded-md border border-slate-300 text-sm text-slate-900 focus:border-[#06b6d4] outline-none"
                    />
                  </div>
                </section>
              </div>

              {/* Columna derecha: Resumen */}
              <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4 lg:sticky lg:top-36">
                <h2 className="text-base font-semibold text-[#0f172a] border-b border-slate-100 pb-3">
                  Resumen del pedido
                </h2>

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span>{money(grossSubtotal)}</span>
                  </div>

                  {productDiscountTotal > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Descuento en productos</span>
                      <span>-{money(productDiscountTotal)}</span>
                    </div>
                  )}

                  {promoProgress.discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Promoción del carrito ({promoProgress.discountPercent}%)</span>
                      <span>-{money(promoProgress.discountAmount)}</span>
                    </div>
                  )}

                  {transferDiscountAmount > 0 ? (
                    <div className="flex justify-between text-emerald-700">
                      <span>Descuento por transferencia ({transferPct}%)</span>
                      <span>-{money(transferDiscountAmount)}</span>
                    </div>
                  ) : (
                    isTransferSelected &&
                    transferPct > 0 &&
                    promoConfig.stackWithProductDiscounts === false && (
                      <div className="flex justify-between text-xs text-slate-500">
                        <span>Transferencia ({transferPct}%)</span>
                        <span>No acumulable con ofertas</span>
                      </div>
                    )
                  )}

                  <div className="flex justify-between text-slate-600">
                    <span>Envío</span>
                    <span>
                      {deliveryType === "PICKUP"
                        ? "Retiro gratis"
                        : shippingCost > 0
                          ? money(shippingCost)
                          : storeConfig.costoEnvioBase > 0
                            ? "Gratis"
                            : "A coordinar por WhatsApp"}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-slate-200 flex items-baseline justify-between">
                    <span className="font-semibold text-[#0f172a]">Total</span>
                    <span className="font-display text-2xl font-bold text-[#0f172a]">
                      {money(finalTotal)}
                    </span>
                  </div>
                </div>

                {errors.submit && (
                  <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
                    {errors.submit}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3 px-4 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>
                    {isSubmitting ? "Enviando pedido..." : "Confirmar y enviar por WhatsApp"}
                  </span>
                </button>

                <p className="text-[11px] text-slate-500 text-center">
                  El pedido se registra y luego se abre WhatsApp con el detalle listo para enviar.
                </p>
              </aside>
            </form>
          </div>
        )}
      </main>

      <Footer />
      <WhatsAppFloatingBtn />
    </div>
  );
}
