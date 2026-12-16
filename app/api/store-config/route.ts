import { NextResponse } from "next/server";
import { prisma } from "@/backend/db/prisma";

export const dynamic = "force-dynamic";

export const STORE_CONFIG_KEY = "STORE_CONFIG";
export const PROMO_CONFIG_KEY = "PROMO_CONFIG";

function safeParseJson<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function GET() {
  try {
    const rows = await prisma.siteConfig.findMany({
      where: {
        key: { in: [STORE_CONFIG_KEY, PROMO_CONFIG_KEY] },
      },
      select: { key: true, value: true },
    });

    const storeRow = rows.find((r) => r.key === STORE_CONFIG_KEY);
    const promoRow = rows.find((r) => r.key === PROMO_CONFIG_KEY);

    const parsedStore = safeParseJson<Record<string, unknown>>(storeRow?.value);
    // Never expose panel user lists on the public endpoint.
    if (parsedStore && "usuariosPanel" in parsedStore) {
      delete parsedStore.usuariosPanel;
    }

    const parsedPromo = safeParseJson<Record<string, unknown>>(promoRow?.value);

    return NextResponse.json({
      storeConfig: parsedStore,
      promoConfig: parsedPromo,
    });
  } catch (error) {
    console.error("Error fetching public store config:", error);
    return NextResponse.json(
      { error: "No se pudo obtener la configuración de la tienda" },
      { status: 500 },
    );
  }
}
