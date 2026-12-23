"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { FrontendProduct } from "@/frontend/adapters/productAdapter";
import { LABELS } from "@/frontend/constants/labels";
import { Breadcrumbs } from "@/frontend/components/ui/Breadcrumbs";
import { ProductCard } from "@/components/product/ProductCard";
import { money, recordProductView } from "@/frontend/utils/store";
import { toSafeImageSrc } from "@/frontend/utils/safeUrl";
import { useCart } from "@/frontend/context/CartContext";
import { useAdminCatalog } from "@/frontend/context/AdminCatalogContext";
import {
  ShoppingCart,
  Check,
  Plus,
  Minus,
  Truck,
  Store,
  Package,
  Star,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface ProductDetailClientProps {
  product: FrontendProduct;
  relatedProducts: FrontendProduct[];
}

export function ProductDetailClient({ product, relatedProducts }: ProductDetailClientProps) {
  const { addItem } = useCart();
  const { storeConfig } = useAdminCatalog();
  const relatedCarouselRef = useRef<HTMLDivElement>(null);

  const handleScrollRelated = (direction: "left" | "right") => {
    const container = relatedCarouselRef.current;
    if (!container) return;
    const step = Math.max(container.clientWidth * 0.75, 280);
    container.scrollBy({
      left: direction === "left" ? -step : step,
      behavior: "smooth",
    });
  };

  // Registra vista anónima del producto para "Productos más vistos" del panel (/admin)
  useEffect(() => {
    if (product?.id) {
      recordProductView(product.id);
    }
  }, [product?.id]);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    product.variants && product.variants.length > 0 ? product.variants[0].id : null,
  );

  const images = (product.images || []).map((img) => toSafeImageSrc(img, "")).filter(Boolean);
  const currentImage = images[selectedImageIndex] || null;

  const handleIncrement = () => setQuantity((prev) => prev + 1);
  const handleDecrement = () => setQuantity((prev) => (prev > 1 ? prev - 1 : 1));

  const handleAddToCart = () => {
    if (!product.inStock) return;

    addItem(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        description: product.description,
        price: product.price,
        originalPrice: product.originalPrice,
        categoryId: product.category.id,
        images: product.images,
        inStock: product.inStock,
        badges: product.badge ? [product.badge] : [],
        sku: product.sku,
        brand: product.brand,
        bulkPresentation: product.content,
      },
      quantity,
    );

    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1600);
  };

  // Breadcrumbs oficiales: Inicio > Catálogo > Rubro > Subrubro > Producto
  const breadcrumbItems = [
    { label: "Inicio", href: "/" },
    { label: "Catálogo", href: "/catalogo" },
    {
      label: product.category.name,
      href: `/catalogo?rubro=${encodeURIComponent(product.category.slug)}`,
    },
    ...(product.subcategory
      ? [
          {
            label: product.subcategory.name,
            href: `/catalogo?rubro=${encodeURIComponent(product.category.slug)}&subrubro=${encodeURIComponent(product.subcategory.slug)}`,
          },
        ]
      : []),
    { label: product.name },
  ];

  // Reseñas reales
  const hasReviews = product.reviews && product.reviews.length > 0;
  const averageRating = hasReviews
    ? (
        product.reviews!.reduce((acc: number, r: { rating: number }) => acc + r.rating, 0) /
        product.reviews!.length
      ).toFixed(1)
    : null;

  return (
    <div className="w-full">
      {/* 1. Breadcrumbs */}
      <div className="mb-6">
        <Breadcrumbs items={breadcrumbItems} />
      </div>

      {/* 2. Tarjeta Principal Tipo Tienda Nube */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 md:p-10 shadow-xs mb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Columna Izquierda: Galería con miniaturas laterales en desktop */}
          <div className="lg:col-span-6 flex flex-col-reverse lg:flex-row gap-3.5 items-start">
            {/* Miniaturas navegables */}
            {images.length > 1 && (
              <div className="flex lg:flex-col items-center gap-2.5 overflow-x-auto lg:overflow-x-visible lg:overflow-y-auto w-full lg:w-20 shrink-0 pb-1 lg:pb-0 lg:max-h-[480px]">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-slate-50 border-2 overflow-hidden shrink-0 transition-all cursor-pointer ${
                      selectedImageIndex === idx
                        ? "border-brand-cyan shadow-xs ring-1 ring-brand-cyan/20"
                        : "border-slate-200 hover:border-slate-300"
                    }`}
                    aria-label={`Ver imagen ${idx + 1}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img}
                      alt={`Miniatura ${idx + 1}`}
                      className="w-full h-full object-contain p-1.5"
                    />
                  </button>
                ))}
              </div>
            )}

            <div className="relative flex-1 aspect-square w-full rounded-2xl bg-white border border-slate-200/80 overflow-hidden flex items-center justify-center p-6 group">
              {currentImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={currentImage}
                  alt={product.name}
                  className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-300">
                  <Package className="w-16 h-16 mb-2 opacity-50" />
                  <span className="text-xs uppercase font-medium">Sin imagen</span>
                </div>
              )}

              {/* Insignia de Oferta o % OFF real */}
              {product.discountPercentage && product.discountPercentage > 0 && product.inStock && (
                <span className="absolute top-4 right-4 px-2.5 py-1 rounded-md text-xs font-black bg-brand-cyan text-white shadow-2xs">
                  {product.discountPercentage}% OFF
                </span>
              )}

              {/* Leyenda Imagen Ilustrativa */}
              {product.isIllustrativeImage && (
                <div className="absolute bottom-3 left-3 pointer-events-none">
                  <span className="text-[10px] font-medium text-slate-500 bg-white/90 backdrop-blur-xs px-2.5 py-1 rounded-md shadow-2xs">
                    {LABELS.illustrativeImage}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Columna Derecha: Información Comercial y Compra */}
          <div className="lg:col-span-6 flex flex-col space-y-6">
            <div>
              {/* Categoría y Marca */}
              <div className="flex items-center gap-2 mb-2 text-xs">
                <Link
                  href={`/categoria/${product.category.slug}`}
                  className="font-bold uppercase tracking-wider text-brand-cyan hover:underline"
                >
                  {product.category.name}
                </Link>
                {product.subcategory && (
                  <>
                    <span className="text-slate-300">/</span>
                    <Link
                      href={`/categoria/${product.category.slug}/${product.subcategory.slug}`}
                      className="font-medium text-slate-500 hover:text-brand-cyan hover:underline"
                    >
                      {product.subcategory.name}
                    </Link>
                  </>
                )}
                {product.brand && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span className="font-semibold text-slate-400">{product.brand}</span>
                  </>
                )}
              </div>

              {/* Nombre del Producto */}
              <h1 className="text-2xl sm:text-3xl font-bold text-brand-blue tracking-tight leading-snug mb-2">
                {product.name}
              </h1>

              {/* Contenido / Presentación y aviso sin stock */}
              {(product.content || !product.inStock) && (
                <div className="flex flex-wrap items-center gap-2 mb-4">
                  {product.content && (
                    <span className="inline-block text-xs font-semibold text-slate-700 bg-slate-100 px-3 py-1 rounded-lg">
                      Presentación: {product.content}
                    </span>
                  )}
                  {!product.inStock && (
                    <span className="inline-block text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 border border-slate-200">
                      Sin stock
                    </span>
                  )}
                </div>
              )}

              {/* Reseñas Reales (Solo si la API las provee) */}
              {hasReviews && (
                <div className="flex items-center gap-1.5 mb-4 text-xs text-amber-500">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  <span className="font-bold text-slate-700">{averageRating}</span>
                  <span className="text-slate-400">({product.reviews!.length} valoraciones)</span>
                </div>
              )}

              {/* Bloque de Precios */}
              <div className="mb-6 p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-1.5">
                {product.originalPrice && product.originalPrice > product.price && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm text-slate-400 line-through">
                      {money(product.originalPrice)}
                    </span>
                    {product.discountPercentage && (
                      <span className="text-xs font-bold text-brand-cyan bg-cyan-50 border border-cyan-200 px-2 py-0.5 rounded">
                        -{product.discountPercentage}%
                      </span>
                    )}
                    <span className="text-xs font-semibold text-emerald-700">
                      Ahorrás {money(product.originalPrice - product.price)}
                    </span>
                  </div>
                )}

                <div className="flex items-baseline gap-2">
                  <div className="text-3xl sm:text-4xl font-bold text-brand-blue tracking-tight">
                    {money(product.price)}
                  </div>
                  {product.wholesalePrice && (
                    <span className="text-xs text-slate-400 font-normal">
                      ({LABELS.retailPrice})
                    </span>
                  )}
                </div>

                {/* Precio por transferencia si la API lo informa */}
                {product.transferPrice && (
                  <p className="text-xs font-semibold text-emerald-700 pt-0.5">
                    {money(product.transferPrice)} {LABELS.transferDiscountText}
                  </p>
                )}
              </div>

              {/* Precio Mayorista Diferenciado (Solo si la API lo entrega) */}
              {product.wholesalePrice && product.wholesaleMinQty && (
                <div className="mb-6 p-3.5 rounded-xl bg-cyan-50/60 border border-cyan-200/80 flex items-start gap-3">
                  <Users className="w-4 h-4 text-brand-cyan shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <strong className="text-cyan-950 block">{LABELS.wholesaleTitle}</strong>
                    <p className="text-cyan-900 mt-0.5">
                      {LABELS.wholesalePriceNotice(product.wholesaleMinQty)}{" "}
                      <strong className="text-brand-blue">{money(product.wholesalePrice)}</strong>{" "}
                      c/u.
                    </p>
                  </div>
                </div>
              )}

              {/* Selector de Variantes (Solo si existen en la API) */}
              {product.variants && product.variants.length > 0 && (
                <div className="mb-6 space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600 block">
                    Seleccionar variante:
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {product.variants.map((variant) => (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                          selectedVariantId === variant.id
                            ? "border-brand-cyan bg-cyan-50 text-brand-blue ring-1 ring-brand-cyan"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                        }`}
                      >
                        {variant.name}
                        {variant.price ? ` (${money(variant.price)})` : ""}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Selector de Cantidad y Botón Agregar */}
              <div className="space-y-3.5 pt-1">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  {/* Selector - 1 + */}
                  <div className="flex items-center justify-between border border-slate-200 rounded-xl p-1 bg-white sm:w-36 shrink-0 h-12">
                    <button
                      type="button"
                      onClick={handleDecrement}
                      disabled={quantity <= 1 || !product.inStock}
                      className="w-10 h-full rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      aria-label={LABELS.decreaseQuantity}
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="text-base font-bold text-slate-800 text-center w-12">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={handleIncrement}
                      disabled={!product.inStock}
                      className="w-10 h-full rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      aria-label={LABELS.increaseQuantity}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Botón Agregar al Carrito */}
                  <button
                    type="button"
                    onClick={handleAddToCart}
                    disabled={!product.inStock}
                    className={`flex-1 h-12 rounded-full font-bold text-xs uppercase tracking-wider text-white flex items-center justify-center gap-2 transition-all shadow-xs hover:shadow-md cursor-pointer ${
                      !product.inStock
                        ? "bg-slate-300 text-slate-500 cursor-not-allowed shadow-none"
                        : isAdded
                          ? "bg-emerald-600 hover:bg-emerald-700"
                          : "bg-brand-cyan hover:bg-brand-cyan-dark active:scale-[0.99]"
                    }`}
                  >
                    {!product.inStock ? (
                      <span>{LABELS.outOfStock}</span>
                    ) : isAdded ? (
                      <>
                        <Check className="w-4 h-4 animate-in zoom-in-50 duration-200" />
                        <span>{LABELS.addedToCart}</span>
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="w-4 h-4" />
                        <span>{LABELS.addToCartButton(money(product.price * quantity))}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Bloque Entrega */}
              <div className="pt-6 border-t border-slate-100 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  {LABELS.deliveryBlockTitle}
                </span>

                <div className="flex items-start gap-3 text-xs text-slate-600">
                  <Store className="w-4 h-4 text-brand-cyan shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-800 block">{LABELS.storePickupTitle}</strong>
                    <span>{LABELS.storePickupAddress}</span>
                  </div>
                </div>

                {storeConfig.envioDomicilioHabilitado && (
                  <div className="flex items-start gap-3 text-xs text-slate-600">
                    <Truck className="w-4 h-4 text-brand-cyan shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-slate-800 block">
                        Envíos a coordinar por WhatsApp
                      </strong>
                      <span>
                        {storeConfig.costoEnvioBase > 0
                          ? `${money(storeConfig.costoEnvioBase)}${
                              storeConfig.envioGratisDesde > 0
                                ? ` · Gratis desde ${money(storeConfig.envioGratisDesde)}`
                                : ""
                            } en Concepción del Uruguay`
                          : "Coordiná por WhatsApp quién y cuándo retira o despacha tu pedido."}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 3. Descripción unificada (incluye modo de uso, superficies y advertencias si existen) */}
        <div className="mt-10 pt-8 border-t border-slate-200">
          <h2 className="font-bold text-base text-brand-blue mb-3">{LABELS.description}</h2>
          <div className="text-sm text-slate-600 leading-relaxed space-y-3 whitespace-pre-line">
            {product.description && <p>{product.description}</p>}
            {product.instructions && (
              <p>
                <strong className="text-slate-800">Modo de uso y dilución: </strong>
                {product.instructions}
              </p>
            )}
            {product.suitableSurfaces && (
              <p>
                <strong className="text-slate-800">Superficies aptas: </strong>
                {product.suitableSurfaces}
              </p>
            )}
            {product.warnings && (
              <p>
                <strong className="text-slate-800">Advertencias: </strong>
                {product.warnings}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* 4. Productos Relacionados en Carrusel */}
      {relatedProducts.length > 0 && (
        <div className="mt-12">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl sm:text-2xl font-bold text-brand-blue tracking-tight">
              {LABELS.relatedProductsTitle}
            </h2>
          </div>

          <div className="relative">
            {relatedProducts.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => handleScrollRelated("left")}
                  aria-label="Productos similares anteriores"
                  className="hidden sm:flex absolute -left-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white border border-slate-200 shadow-md items-center justify-center text-slate-600 hover:text-brand-cyan hover:border-brand-cyan transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleScrollRelated("right")}
                  aria-label="Siguientes productos similares"
                  className="hidden sm:flex absolute -right-3 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white border border-slate-200 shadow-md items-center justify-center text-slate-600 hover:text-brand-cyan hover:border-brand-cyan transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            <div
              ref={relatedCarouselRef}
              className="flex gap-4 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {relatedProducts.map((relProduct) => (
                <div
                  key={relProduct.id}
                  className="w-[72%] sm:w-[46%] md:w-[31%] lg:w-[23.5%] shrink-0"
                >
                  <ProductCard product={relProduct} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
