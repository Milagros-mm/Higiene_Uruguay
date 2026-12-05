import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/backend/auth/requireAdmin";
import {
  createCloudinaryUploadSignature,
  deleteCloudinaryAsset,
} from "@/backend/services/cloudinaryService";

export const dynamic = "force-dynamic";

const signRequestSchema = z.object({
  subfolder: z.string().max(60).optional(),
});

const deleteImageSchema = z.object({
  publicId: z.string().min(1).max(300),
});

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const rawBody = await request.json().catch(() => ({}));
    const parsed = signRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "Parámetros inválidos" }, { status: 400 });
    }

    const payload = createCloudinaryUploadSignature(parsed.data.subfolder);
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Error generating Cloudinary upload signature:", error);
    return NextResponse.json(
      { error: "No se pudo preparar la carga de imágenes" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = deleteImageSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json({ error: "publicId requerido" }, { status: 400 });
    }

    const deleted = await deleteCloudinaryAsset(parsed.data.publicId);
    return NextResponse.json({ deleted });
  } catch (error) {
    console.error("Error deleting Cloudinary asset:", error);
    return NextResponse.json({ error: "No se pudo eliminar la imagen" }, { status: 500 });
  }
}
