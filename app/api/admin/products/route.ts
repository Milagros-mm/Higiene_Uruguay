import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || undefined;
    const categoryId = searchParams.get("categoryId") || undefined;
    const onlyInvalidStock = searchParams.get("stockSinDato") === "true";
    const pageRaw = Number(searchParams.get("page") || "1");
    const limitRaw = Number(searchParams.get("limit") || "100");
    const page = Number.isFinite(pageRaw) ? Math.max(1, Math.floor(pageRaw)) : 1;
    const limit = Number.isFinite(limitRaw)
      ? Math.min(500, Math.max(1, Math.floor(limitRaw)))
      : 100;

    const where: Prisma.ProductWhereInput = {};
    if (categoryId) {
      where.categoryId = categoryId === "unassigned" ? null : categoryId;
    }
    if (onlyInvalidStock) {
      where.stockWithoutValidData = true;
    }
    if (q) {
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { erpName: { contains: q, mode: "insensitive" } },
        { sku: { contains: q, mode: "insensitive" } },
        { barcode: { contains: q, mode: "insensitive" } },
      ];
    }

    const [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, slug: true } },
          subCategory: { select: { id: true, name: true, slug: true } },
          brand: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { order: "asc" } },
        },
        orderBy: [{ updatedAt: "desc" }, { name: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      products,
    });
  } catch (error) {
    console.error("Error listing admin products:", error);
    return NextResponse.json({ error: "Error al obtener productos" }, { status: 500 });
  }
}

export async function POST() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  return NextResponse.json(
    { error: "Los productos se cargan únicamente desde Apollo; no se crean desde la web." },
    { status: 403 },
  );
}
