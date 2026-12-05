import { NextRequest, NextResponse } from "next/server";
import { getBackendCatalog } from "@/backend/services/catalogService";
import { BackendCatalogFilters } from "@/backend/types/catalog";

export const dynamic = "force-dynamic";

const PUBLIC_CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
};

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    // Soporta tanto la nomenclatura interna como parámetros visibles de consulta
    const rubroSlug = searchParams.get("rubro") || searchParams.get("categoria") || undefined;
    const subrubroSlug =
      searchParams.get("subrubro") || searchParams.get("subcategoria") || undefined;

    // Marcas múltiples: ?marca=Spartan,Ecolab o ?marcas=Spartan&marcas=Ecolab
    const marcasParam = searchParams.get("marcas") || searchParams.get("marca") || undefined;
    const marcas = marcasParam
      ? marcasParam
          .split(",")
          .map((m) => m.trim())
          .filter(Boolean)
      : undefined;

    const precioMinRaw = searchParams.get("precio_min");
    const precioMaxRaw = searchParams.get("precio_max");
    const precioMin =
      precioMinRaw !== null && precioMinRaw !== "" && Number.isFinite(Number(precioMinRaw))
        ? Number(precioMinRaw)
        : undefined;
    const precioMax =
      precioMaxRaw !== null && precioMaxRaw !== "" && Number.isFinite(Number(precioMaxRaw))
        ? Number(precioMaxRaw)
        : undefined;
    const q = searchParams.get("q") || undefined;
    const orden = (searchParams.get("orden") as BackendCatalogFilters["orden"]) || undefined;
    const paginaRaw = Number(searchParams.get("pagina") || "1");
    const limiteRaw = Number(searchParams.get("limite") || "12");
    const pagina = Number.isFinite(paginaRaw) ? Math.max(1, Math.floor(paginaRaw)) : 1;
    const limite = Number.isFinite(limiteRaw)
      ? Math.min(100, Math.max(1, Math.floor(limiteRaw)))
      : 12;

    const data = await getBackendCatalog({
      rubroSlug,
      subrubroSlug,
      marcas,
      precioMin,
      precioMax,
      q,
      orden,
      pagina,
      limite,
    });

    return NextResponse.json(data, { headers: PUBLIC_CACHE_HEADERS });
  } catch (error) {
    console.error("Error en API /api/products:", error);
    return NextResponse.json({ error: "Error al consultar catálogo" }, { status: 500 });
  }
}
