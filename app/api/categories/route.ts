import { NextResponse } from "next/server";
import { getAllCategories } from "@/backend/services/productService";

export const dynamic = "force-dynamic";

const PUBLIC_CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
};

export async function GET() {
  try {
    const categories = await getAllCategories();
    return NextResponse.json({ categories }, { headers: PUBLIC_CACHE_HEADERS });
  } catch (error) {
    console.error("Error en API /api/categories:", error);
    return NextResponse.json({ error: "Error al consultar categorías" }, { status: 500 });
  }
}
