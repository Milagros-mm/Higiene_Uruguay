"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ShoppingCart, Check, Tags } from "lucide-react";
import { FrontendProduct } from "@/frontend/adapters/productAdapter";
import {
  DEFAULT_PRODUCT_PLACEHOLDER,
  getCategoryPlaceholderImage,
  StoreProduct,
} from "@/frontend/services/storeData";
import { Product } from "@/types";
import { money } from "@/frontend/utils/store";
import { addItemToStoredWholesaleList } from "@/frontend/utils/wholesale";
import { useCart } from "@/frontend/context/CartContext";
import { toSafeIdSegment, toSafeImageSrc } from "@/frontend/utils/safeUrl";

type ProductCardItem =
  | (FrontendProduct & Partial<Product> & Partial<StoreProduct>)
  | (Product & Partial<FrontendProduct> & Partial<StoreProduct>)
  | (StoreProduct & Partial<Product> & Partial<FrontendProduct>);

interface ProductCardProps {
  product: ProductCardItem;
  wholesaleMode?: boolean;
}

export function ProductCard({ product, wholesaleMode = false }: ProductCardProps) {
  const { addItem } = useCart();
  const [isAdded, setIsAdded] = useState(false);

  const categoryName =
    typeof product.category === "object" && product.category?.name
      ? product.category.name
      : product.categoryName || "Otros";

  const brandName = product.brand?.trim() || "";
  const presentation = product.presentation || product.content || product.bulkPresentation || "";
  const isBulk = Boolean(product.isBulk);
  const canBuy = product.inStock !== false;
  const requiresStockInquiry = false;
  const fallbackImage = getCategoryPlaceholderImage(categoryName, product.name);
  const imageSrc =
    product.images && product.images.length > 0 && product.images[0]
      ? product.images[0] === "/images/products/bidon.svg" ||
        product.images[0] === DEFAULT_PRODUCT_PLACEHOLDER
        ? fallbackImage
        : product.images[0]
      : fallbackImage;

  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
  const discountPercentage =
    product.discountPercentage ||
    (hasDiscount && product.originalPrice
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : undefined);

  const hasTransferPrice = Boolean(product.transferPrice && product.transferPrice < product.price);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!canBuy) return;

    addItem({
      id: product.id,
      slug: product.slug,
      name: product.name,
      description: product.description || "",
      price: product.price,
      originalPrice: product.originalPrice,
      categoryId:
        (typeof product.category === "object" ? product.category?.id : undefined) ||
        product.categoryId ||
        "otros",
      categoryName,
      images: [imageSrc],
      inStock: canBuy,
      badges: isBulk ? ["Suelto"] : [],
      sku: product.sku,
      brand: brandName || undefined,
      isBulk,
      bulkPresentation: presentation || undefined,
      requiresStockInquiry,
    });

    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1400);
  };

  const handleAddToWholesale = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    addItemToStoredWholesaleList({
      productId: product.id,
      name: product.name,
      presentation,
      image: imageSrc,
      isBulk,
      hasImmediateStock: canBuy,
      retailUnitPrice: product.price,
    });

    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1400);
  };

  return (
    <Link
      href={`/producto/${toSafeIdSegment(product.slug)}`}
      className="group flex flex-col h-full bg-white rounded-2xl border border-slate-200 hover:border-brand-cyan shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden relative"
    >
      {/* 1. Foto cuadrada sobre fondo neutro */}
      <div className="relative aspect-square w-full bg-slate-50 p-4 overflow-hidden flex items-center justify-center border-b border-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={toSafeImageSrc(imageSrc, DEFAULT_PRODUCT_PLACEHOLDER)}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
        />

        {!canBuy && wholesaleMode && (
          <span className="absolute top-2.5 left-2.5 inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold text-white bg-slate-700">
            Sin stock
          </span>
        )}

        {/* Único indicador de descuento con contraste AA (#0e7490 + blanco = 5.36:1) */}
        {discountPercentage && discountPercentage > 0 && canBuy && (
          <span className="absolute top-2.5 right-2.5 inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-brand-cyan text-white">
            -{discountPercentage}%
          </span>
        )}
      </div>

      {/* 2. Cuerpo de la tarjeta */}
      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between">
        <div>
          {/* Categoría y Marca en líneas separadas (contraste AA #0e7490) */}
          <div className="space-y-0.5 mb-1.5">
            <div className="text-[11px] font-semibold text-brand-cyan leading-snug">
              {categoryName}
            </div>
            <div className="text-[11px] text-slate-600 font-medium leading-snug min-h-[15px]">
              {brandName}
            </div>
          </div>

          {/* Nombre (máx 2 líneas) */}
          <h3 className="font-bold text-sm text-[#0f172a] leading-snug line-clamp-2 min-h-[2.5rem] group-hover:text-brand-cyan transition-colors mb-1.5">
            {product.name}
          </h3>

          {/* Presentación */}
          {presentation && (
            <div className="mb-1.5">
              <span className="inline-block text-[11px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                {presentation}
              </span>
            </div>
          )}

          {/* Producto suelto (etiqueta informativa) */}
          {isBulk && (
            <div className="text-[11px] font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-md px-2 py-0.5 w-fit mt-1">
              Suelto
            </div>
          )}
        </div>

        {/* 3. Precios alineados horizontalmente (espacios fijos reservados) y botón Agregar >= 44px en celular */}
        <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-2.5">
          <div className="space-y-0.5">
            {/* Espacio reservado para precio tachado */}
            <div className="min-h-[16px] text-xs text-slate-500 line-through">
              {hasDiscount && product.originalPrice ? money(product.originalPrice) : ""}
            </div>

            {/* Precio principal */}
            <div className="text-lg font-extrabold text-[#0f172a] leading-tight">
              {money(product.price)}
            </div>

            {/* Espacio reservado para transferencia o leyenda "No acumulable con otras ofertas" */}
            <div className="min-h-[18px] text-[11px] leading-snug">
              {hasTransferPrice && product.transferPrice ? (
                <span className="font-semibold text-emerald-800">
                  {money(product.transferPrice)} con transferencia
                </span>
              ) : hasDiscount ? (
                <span className="text-slate-500">No acumulable con otras ofertas</span>
              ) : null}
            </div>
          </div>

          <div className="flex justify-end">
            {wholesaleMode ? (
              <button
                type="button"
                onClick={handleAddToWholesale}
                className={`w-full sm:w-auto min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  isAdded
                    ? "bg-emerald-700 border-emerald-700 text-white"
                    : "bg-[#0f172a] hover:bg-[#1e293b] text-white border-[#0f172a]"
                }`}
              >
                {isAdded ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>En lista</span>
                  </>
                ) : (
                  <>
                    <Tags className="w-3.5 h-3.5" />
                    <span>A cotización</span>
                  </>
                )}
              </button>
            ) : canBuy ? (
              <button
                type="button"
                onClick={handleAddToCart}
                className={`w-full sm:w-auto min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  isAdded
                    ? "bg-emerald-700 border-emerald-700 text-white"
                    : "bg-white hover:bg-brand-cyan text-[#0f172a] hover:text-white border-slate-300 hover:border-brand-cyan"
                }`}
              >
                {isAdded ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Agregado</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Agregar</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="w-full sm:w-auto min-h-[44px] sm:min-h-[38px] inline-flex items-center justify-center px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-500 border border-slate-200 cursor-not-allowed"
              >
                Sin stock
              </button>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
