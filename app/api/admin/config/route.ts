import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/backend/db/prisma";
import { requireAdmin } from "@/backend/auth/requireAdmin";
import { PROMO_CONFIG_KEY, STORE_CONFIG_KEY } from "@/backend/services/storeConfigConstants";

export const dynamic = "force-dynamic";

const paymentMethodSchema = z.object({
  id: z.string().trim().min(1).max(60),
  nombre: z.string().trim().min(1).max(120),
  habilitado: z.boolean(),
});

const bankAccountSchema = z.object({
  id: z.string().trim().min(1).max(60),
  banco: z.string().trim().max(120),
  titular: z.string().trim().max(150),
  alias: z.string().trim().max(120),
  cbu: z.string().trim().max(40),
  activa: z.boolean(),
});

const homeCardSchema = z.object({
  titulo: z.string().trim().max(120),
  texto: z.string().trim().max(400),
});

const storeConfigSchema = z.object({
  nombre: z.string().trim().min(1).max(120),
  logoUrl: z.string().trim().max(2000).optional().default(""),
  telefono: z.string().trim().max(60).optional().default(""),
  mostrarTelefonoPublico: z.boolean().default(false),
  whatsapp: z.string().trim().max(40).optional().default(""),
  email: z.string().trim().max(150).optional().default(""),
  direccion: z.string().trim().max(250).optional().default(""),
  mapsUrl: z.string().trim().max(500).optional().default(""),
  horarios: z.string().trim().max(300).optional().default(""),
  instagram: z.string().trim().max(300).optional().default(""),
  facebook: z.string().trim().max(300).optional().default(""),
  envioDomicilioHabilitado: z.boolean().default(true),
  retiroLocalHabilitado: z.boolean().default(true),
  costoEnvioBase: z.number().min(0).max(1_000_000).default(0),
  envioGratisDesde: z.number().min(0).max(10_000_000).default(0),
  aclaracionEnvio: z.string().trim().max(400).optional().default(""),
  pagoTransferenciaHabilitado: z.boolean().default(true),
  pagoEfectivoHabilitado: z.boolean().default(true),
  descuentoTransferenciaPorcentaje: z.number().min(0).max(95).default(0),
  mediosPago: z.array(paymentMethodSchema).max(15).default([]),
  aclaracionPago: z.string().trim().max(400).optional().default(""),
  cuentasBancarias: z.array(bankAccountSchema).max(10).default([]),
  home: z
    .object({
      heroFotoUrl: z.string().trim().max(2000).optional().default(""),
      heroFotos: z.array(z.string().trim().max(2000)).max(8).optional().default([]),
      heroTitulo: z.string().trim().max(200).optional().default(""),
      heroTexto: z.string().trim().max(400).optional().default(""),
      tarjetas: z.array(homeCardSchema).max(6).optional().default([]),
      mayoristaTitulo: z.string().trim().max(200).optional().default(""),
      mayoristaTexto: z.string().trim().max(500).optional().default(""),
      nuestraTiendaTexto: z.string().trim().max(1500).optional().default(""),
      nuestraTiendaFotoUrl: z.string().trim().max(2000).optional().default(""),
      avisoBarraSuperior: z.string().trim().max(250).optional().default(""),
    })
    .optional(),
});

const promoConfigSchema = z.object({
  thresholdAmount: z.number().min(0).max(10_000_000),
  discountPercent: z.number().min(0).max(95),
  benefitTitle: z.string().trim().max(160),
  isActive: z.boolean(),
  bannerText: z.string().trim().max(250),
  stackWithProductDiscounts: z.boolean().optional(),
});

const updateConfigPayloadSchema = z.object({
  storeConfig: storeConfigSchema,
  promoConfig: promoConfigSchema.optional(),
});

export async function GET() {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const rows = await prisma.siteConfig.findMany({
      where: { key: { in: [STORE_CONFIG_KEY, PROMO_CONFIG_KEY] } },
      select: { key: true, value: true },
    });

    const storeRow = rows.find((r) => r.key === STORE_CONFIG_KEY);
    const promoRow = rows.find((r) => r.key === PROMO_CONFIG_KEY);

    return NextResponse.json({
      storeConfig: storeRow ? JSON.parse(storeRow.value) : null,
      promoConfig: promoRow ? JSON.parse(promoRow.value) : null,
    });
  } catch (error) {
    console.error("Error loading admin store config:", error);
    return NextResponse.json({ error: "Error al cargar configuración" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const { errorResponse } = await requireAdmin();
  if (errorResponse) return errorResponse;

  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = updateConfigPayloadSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Datos de configuración inválidos",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 },
      );
    }

    const { storeConfig, promoConfig } = parsed.data;

    await prisma.siteConfig.upsert({
      where: { key: STORE_CONFIG_KEY },
      create: { key: STORE_CONFIG_KEY, value: JSON.stringify(storeConfig) },
      update: { value: JSON.stringify(storeConfig) },
    });

    if (promoConfig) {
      await prisma.siteConfig.upsert({
        where: { key: PROMO_CONFIG_KEY },
        create: { key: PROMO_CONFIG_KEY, value: JSON.stringify(promoConfig) },
        update: { value: JSON.stringify(promoConfig) },
      });
    }

    return NextResponse.json({ ok: true, storeConfig, promoConfig });
  } catch (error) {
    console.error("Error saving admin store config:", error);
    return NextResponse.json({ error: "Error al guardar la configuración" }, { status: 500 });
  }
}
