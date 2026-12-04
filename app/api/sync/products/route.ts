import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { verifySyncRequest } from "@/backend/auth/verifySyncKey";
import { toSlug } from "@/backend/services/slugUtils";

export const dynamic = "force-dynamic";

const MAX_BATCH_SIZE = 200;
const UPDATE_CONCURRENCY = 20;

const syncProductItemSchema = z.object({
  sku: z.string().trim().min(1).max(40),
  erpName: z.string().trim().min(1).max(200),
  formattedName: z.string().trim().min(1).max(200),
  price: z.number().min(0),
  stock: z.number().int().min(0),
  stockWithoutValidData: z.boolean(),
  barcode: z.string().trim().max(40).nullable().optional(),
  erpRubroCode: z.string().trim().max(20).nullable().optional(),
  erpSubrubroCode: z.string().trim().max(20).nullable().optional(),
  erpBrandCode: z.string().trim().max(20).nullable().optional(),
  erpActive: z.boolean(),
});

const syncPayloadSchema = z.object({
  products: z.array(syncProductItemSchema).max(MAX_BATCH_SIZE).default([]),
  deletedSkus: z.array(z.string().trim().min(1).max(40)).max(2000).optional(),
  trigger: z.enum(["AUTO", "CLI"]).optional().default("AUTO"),
  isFinalBatch: z.boolean().optional().default(true),
  stats: z
    .object({
      totalRead: z.number().int().min(0),
      totalCreatedSoFar: z.number().int().min(0).default(0),
      totalUpdatedSoFar: z.number().int().min(0).default(0),
      totalDeactivatedSoFar: z.number().int().min(0).default(0),
      durationMs: z.number().int().min(0).default(0),
    })
    .optional(),
});

function buildUniqueProductSlug(formattedName: string, sku: string): string {
  const cleanName = toSlug(formattedName) || "producto";
  const cleanSku = toSlug(sku) || sku.toLowerCase();
  return `${cleanName}-${cleanSku}`;
}

export async function POST(request: NextRequest) {
  const authError = verifySyncRequest(request);
  if (authError) return authError;

  const startedAt = Date.now();

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = syncPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Payload de sincronización inválido",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const { products, deletedSkus = [], trigger, isFinalBatch, stats } = parsed.data;
    const now = new Date();

    let createdCount = 0;
    let updatedCount = 0;
    let deactivatedCount = 0;

    if (products.length > 0) {
      const skus = products.map((p) => p.sku);
      const existingRecords = await prisma.product.findMany({
        where: { sku: { in: skus } },
        select: {
          id: true,
          sku: true,
          isNameEdited: true,
          erpActive: true,
        },
      });

      const existingBySku = new Map(
        existingRecords
          .filter((record): record is typeof record & { sku: string } => Boolean(record.sku))
          .map((record) => [record.sku, record]),
      );

      const toCreate = [];
      const toUpdate: Array<{
        id: string;
        isNameEdited: boolean;
        wasErpActive: boolean;
        item: z.infer<typeof syncProductItemSchema>;
      }> = [];

      for (const item of products) {
        const existing = existingBySku.get(item.sku);
        if (!existing) {
          toCreate.push({
            sku: item.sku,
            name: item.formattedName,
            erpName: item.erpName,
            isNameEdited: false,
            slug: buildUniqueProductSlug(item.formattedName, item.sku),
            price: item.price,
            stock: item.stock,
            stockWithoutValidData: item.stockWithoutValidData,
            barcode: item.barcode || null,
            erpRubroCode: item.erpRubroCode || null,
            erpSubrubroCode: item.erpSubrubroCode || null,
            erpBrandCode: item.erpBrandCode || null,
            erpActive: item.erpActive,
            isActive: true,
            trackStock: false,
            isBulk: false,
            lastSyncedAt: now,
          });
        } else {
          toUpdate.push({
            id: existing.id,
            isNameEdited: existing.isNameEdited,
            wasErpActive: existing.erpActive,
            item,
          });
        }
      }

      if (toCreate.length > 0) {
        const result = await prisma.product.createMany({
          data: toCreate,
          skipDuplicates: true,
        });
        createdCount += result.count;
      }

      for (let i = 0; i < toUpdate.length; i += UPDATE_CONCURRENCY) {
        const chunk = toUpdate.slice(i, i + UPDATE_CONCURRENCY);
        await Promise.all(
          chunk.map(({ id, isNameEdited, wasErpActive, item }) => {
            if (wasErpActive && !item.erpActive) {
              deactivatedCount += 1;
            }
            // Respect data sovereignty: never overwrite web-owned fields (isActive, description, images, categories, brand, isBulk, trackStock).
            return prisma.product.update({
              where: { id },
              data: {
                erpName: item.erpName,
                ...(isNameEdited ? {} : { name: item.formattedName }),
                price: item.price,
                stock: item.stock,
                stockWithoutValidData: item.stockWithoutValidData,
                barcode: item.barcode || null,
                erpRubroCode: item.erpRubroCode || null,
                erpSubrubroCode: item.erpSubrubroCode || null,
                erpBrandCode: item.erpBrandCode || null,
                erpActive: item.erpActive,
                lastSyncedAt: now,
              },
            });
          }),
        );
        updatedCount += chunk.length;
      }
    }

    if (deletedSkus.length > 0) {
      const deletedResult = await prisma.product.updateMany({
        where: {
          sku: { in: deletedSkus },
          erpActive: true,
        },
        data: {
          erpActive: false,
          lastSyncedAt: now,
        },
      });
      deactivatedCount += deletedResult.count;
    }

    if (isFinalBatch) {
      const totalDuration = stats?.durationMs ?? Date.now() - startedAt;
      await prisma.syncLog.create({
        data: {
          trigger,
          status: "SUCCESS",
          totalRead: stats?.totalRead ?? products.length,
          createdCount: (stats?.totalCreatedSoFar ?? 0) + createdCount,
          updatedCount: (stats?.totalUpdatedSoFar ?? 0) + updatedCount,
          deactivatedCount: (stats?.totalDeactivatedSoFar ?? 0) + deactivatedCount,
          durationMs: totalDuration,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      created: createdCount,
      updated: updatedCount,
      deactivated: deactivatedCount,
    });
  } catch (error) {
    console.error("Error in POST /api/sync/products:", error);
    await prisma.syncLog
      .create({
        data: {
          trigger: "AUTO",
          status: "ERROR",
          durationMs: Date.now() - startedAt,
          errorMessage: "Error interno al procesar lote de sincronización",
        },
      })
      .catch(() => {});

    return NextResponse.json(
      { error: "Error interno al procesar la sincronización" },
      { status: 500 },
    );
  }
}
