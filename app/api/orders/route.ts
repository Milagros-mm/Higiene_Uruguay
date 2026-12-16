import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/backend/auth/auth";
import { prisma } from "@/backend/db/prisma";
import { applyBestDiscount, getActiveDiscounts } from "@/backend/services/discountUtils";
import {
  computeVisualStock,
  getPendingReservedStockMap,
} from "@/backend/services/stockAvailability";

export const dynamic = "force-dynamic";

const BASE_ORDER_NUMBER = 1046;

const orderItemInputSchema = z.object({
  productId: z.string().trim().min(1).max(120),
  quantity: z.number().int().min(1).max(1000),
  presentation: z.string().trim().max(120).optional(),
});

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(150),
  customerPhone: z.string().trim().min(7).max(40),
  customerEmail: z.string().trim().email().max(150).optional().or(z.literal("")),
  deliveryMode: z.enum(["Retiro en local", "Envío a domicilio"]),
  deliveryAddress: z.string().trim().max(300).optional(),
  paymentMethod: z.string().trim().min(2).max(60),
  notes: z.string().trim().max(1000).optional(),
  bulkPreference: z.enum(["Consultar reemplazo", "Quitar del pedido"]).optional(),
  cartDiscount: z.number().min(0).max(10_000_000).optional().default(0),
  shippingCost: z.number().min(0).max(1_000_000).optional().default(0),
  items: z.array(orderItemInputSchema).min(1).max(100),
});

async function generateNextOrderNumber(): Promise<string> {
  const latest = await prisma.order.findFirst({
    where: { orderNumber: { not: null } },
    orderBy: { createdAt: "desc" },
    select: { orderNumber: true },
  });

  const parsed = latest?.orderNumber ? Number.parseInt(latest.orderNumber, 10) : NaN;
  const candidate =
    Number.isFinite(parsed) && parsed >= BASE_ORDER_NUMBER ? parsed + 1 : BASE_ORDER_NUMBER;
  return String(candidate);
}

export async function GET() {
  try {
    const session = await auth();
    const user = session?.user as { id?: string; email?: string | null } | undefined;

    if (!user?.id && !user?.email) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const filters: Array<{ userId?: string; customerEmail?: string }> = [];
    if (user.id) filters.push({ userId: user.id });
    if (user.email) filters.push({ customerEmail: user.email.toLowerCase().trim() });

    const orders = await prisma.order.findMany({
      where: { OR: filters },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ orders });
  } catch (error) {
    console.error("Error fetching authenticated user orders:", error);
    return NextResponse.json({ error: "Error al obtener tus pedidos" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.json().catch(() => null);
    const parsed = createOrderSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Datos del pedido inválidos", details: parsed.error.flatten().fieldErrors },
        { status: 400 },
      );
    }

    const input = parsed.data;
    if (input.deliveryMode === "Envío a domicilio" && !input.deliveryAddress?.trim()) {
      return NextResponse.json(
        { error: "Ingresá una dirección para envío a domicilio" },
        { status: 400 },
      );
    }

    const productIds = Array.from(new Set(input.items.map((i) => i.productId)));
    const [session, dbProducts, activeDiscounts, reservedMap] = await Promise.all([
      auth(),
      prisma.product.findMany({
        where: {
          id: { in: productIds },
          erpActive: true,
          isActive: true,
          price: { gt: 0 },
        },
        select: {
          id: true,
          name: true,
          unit: true,
          price: true,
          categoryId: true,
          stock: true,
          trackStock: true,
          isBulk: true,
        },
      }),
      getActiveDiscounts(),
      getPendingReservedStockMap(),
    ]);

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    let subtotal = 0;
    let discountProducts = 0;
    const normalizedItems: Array<{
      productId: string;
      nombre: string;
      presentacion?: string;
      cantidad: number;
      precioUnitario: number;
      descuentoAplicado?: number;
      esSuelto?: boolean;
    }> = [];

    for (const reqItem of input.items) {
      const product = productMap.get(reqItem.productId);
      if (!product) {
        return NextResponse.json(
          { error: "Uno o más productos del carrito ya no están disponibles" },
          { status: 409 },
        );
      }

      if (product.trackStock) {
        const { availableStock } = computeVisualStock(
          product.stock,
          true,
          reservedMap.get(product.id) || 0,
        );
        if (availableStock < reqItem.quantity) {
          return NextResponse.json(
            { error: `Stock insuficiente para "${product.name}" (disponible: ${availableStock})` },
            { status: 409 },
          );
        }
      }

      const discountResult = applyBestDiscount(
        product.price,
        product.id,
        product.categoryId,
        activeDiscounts,
      );
      const unitBasePrice = product.price;
      const unitFinalPrice = discountResult.finalPrice;
      const itemDiscount = Math.max(0, (unitBasePrice - unitFinalPrice) * reqItem.quantity);

      subtotal += unitBasePrice * reqItem.quantity;
      discountProducts += itemDiscount;

      normalizedItems.push({
        productId: product.id,
        nombre: product.name,
        presentacion: reqItem.presentation || product.unit || undefined,
        cantidad: reqItem.quantity,
        precioUnitario: unitFinalPrice,
        descuentoAplicado: itemDiscount > 0 ? itemDiscount : undefined,
        esSuelto: product.isBulk,
      });
    }

    const subtotalAfterProductDiscounts = Math.max(0, subtotal - discountProducts);
    const boundedCartDiscount = Math.min(input.cartDiscount, subtotalAfterProductDiscounts);
    const total = Math.max(
      0,
      subtotalAfterProductDiscounts - boundedCartDiscount + input.shippingCost,
    );

    const sessionUserId = (session?.user as { id?: string } | undefined)?.id || null;
    const orderNumber = await generateNextOrderNumber();

    const order = await prisma.order.create({
      data: {
        orderNumber,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail ? input.customerEmail : null,
        deliveryMode: input.deliveryMode,
        deliveryAddress:
          input.deliveryMode === "Envío a domicilio" ? input.deliveryAddress?.trim() || null : null,
        notes: input.notes?.trim() || null,
        bulkPreference: input.bulkPreference || null,
        items: normalizedItems,
        subtotal,
        discountProducts,
        discountCart: boundedCartDiscount,
        total,
        paymentMethod: input.paymentMethod,
        paymentStatus: "Pendiente",
        status: "PENDIENTE",
        userId: sessionUserId,
      },
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error) {
    console.error("Error creating order in POST /api/orders:", error);
    return NextResponse.json({ error: "Error al registrar el pedido" }, { status: 500 });
  }
}
