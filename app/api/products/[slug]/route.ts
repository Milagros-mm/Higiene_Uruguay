import { NextRequest, NextResponse } from "next/server";
import {
  getBackendProductBySlug,
  getBackendRelatedProducts,
} from "@/backend/services/catalogService";

export const dynamic = "force-dynamic";

const PUBLIC_CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
};

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const producto = await getBackendProductBySlug(slug);

    if (!producto) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
    }

    const relacionados = await getBackendRelatedProducts(producto.id, 4);

    return NextResponse.json(
      {
        producto,
        relacionados,
      },
      { headers: PUBLIC_CACHE_HEADERS },
    );
  } catch (error) {
    console.error("Error en API /api/products/[slug]:", error);
    return NextResponse.json({ error: "Error al consultar el producto" }, { status: 500 });
  }
}
