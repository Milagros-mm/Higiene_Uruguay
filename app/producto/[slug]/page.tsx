import React from "react";
import { notFound } from "next/navigation";
import {
  getBackendProductBySlug,
  getBackendRelatedProducts,
} from "@/backend/services/catalogService";
import { FrontendProduct, adaptBackendProduct } from "@/frontend/adapters/productAdapter";
import { DATA_SOURCE, DEFAULT_PRODUCT_PLACEHOLDER } from "@/frontend/services/storeData";
import { allProducts, categories as mockCategories } from "@/frontend/mock/mock-data";
import type { Product } from "@/types";
import { Header } from "@/frontend/components/layout/Header";
import { Footer } from "@/frontend/components/layout/Footer";
import { WhatsAppFloatingBtn } from "@/frontend/components/layout/WhatsAppFloatingBtn";
import { ProductDetailClient } from "@/frontend/components/product/ProductDetailClient";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

function adaptMockProductToFrontend(product: Product): FrontendProduct {
  const cat = mockCategories.find(
    (c) => c.id === product.categoryId || c.slug === product.categoryId,
  );
  const images =
    product.images && product.images.length > 0 ? product.images : [DEFAULT_PRODUCT_PLACEHOLDER];
  const discountPercentage =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : undefined;

  return {
    id: product.id,
    sku: product.sku || product.id,
    slug: product.slug,
    name: product.name,
    brand: product.brand,
    content: product.bulkPresentation,
    description: product.description,
    instructions: product.dilutionInstructions,
    warnings: product.precautions,
    suitableSurfaces: product.suitableSurfaces,
    category: {
      id: cat?.id || product.categoryId || "general",
      name: cat?.name || product.categoryName || "General",
      slug: cat?.slug || product.categorySlug || "general",
    },
    price: product.price,
    originalPrice: product.originalPrice,
    discountPercentage,
    transferPrice: Math.round(product.price * 0.9),
    inStock: product.inStock,
    stockQuantity: product.stock,
    images,
    isIllustrativeImage: images[0] === DEFAULT_PRODUCT_PLACEHOLDER,
    badge: !product.inStock ? "sin_stock" : discountPercentage ? "oferta" : undefined,
  };
}

async function loadProductDetail(
  rawSlug: string,
): Promise<{ product: FrontendProduct; related: FrontendProduct[] } | null> {
  if (DATA_SOURCE === "api") {
    const backendProduct = await getBackendProductBySlug(rawSlug);
    if (!backendProduct) return null;
    const related = await getBackendRelatedProducts(backendProduct.id, 4);
    return {
      product: adaptBackendProduct(backendProduct),
      related: related.map(adaptBackendProduct),
    };
  }

  const clean = decodeURIComponent(rawSlug).toLowerCase().trim();
  const found = allProducts.find(
    (p) => p.slug.toLowerCase() === clean || p.id.toLowerCase() === clean,
  );
  if (!found) return null;

  const related = allProducts
    .filter((p) => p.id !== found.id && p.categoryId === found.categoryId)
    .slice(0, 4);

  return {
    product: adaptMockProductToFrontend(found),
    related: related.map(adaptMockProductToFrontend),
  };
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  try {
    const data = await loadProductDetail(slug);

    if (!data?.product) {
      return {
        title: "Producto no encontrado | Higiene Uruguay",
      };
    }

    return {
      title: `${data.product.name} | Higiene Uruguay`,
      description: data.product.description.slice(0, 160),
      openGraph: {
        title: data.product.name,
        description: data.product.description,
        images:
          data.product.images && data.product.images.length > 0 ? [data.product.images[0]] : [],
      },
    };
  } catch {
    return {
      title: "Producto | Higiene Uruguay",
    };
  }
}

export default async function ProductDetailPage({ params }: Props) {
  const { slug } = await params;

  let productData: { product: FrontendProduct; related: FrontendProduct[] } | null = null;
  try {
    productData = await loadProductDetail(slug);
  } catch (error) {
    console.error("Error loading product detail:", error);
    notFound();
  }

  if (!productData || !productData.product) {
    notFound();
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/40">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-6 sm:py-10 max-w-7xl">
        <ProductDetailClient
          product={productData.product}
          relatedProducts={productData.related || []}
        />
      </main>

      <Footer />
      <WhatsAppFloatingBtn productName={productData.product.name} />
    </div>
  );
}
