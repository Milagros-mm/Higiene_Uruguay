import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateDiscountPercentage,
  computeCartTotals,
  reconcileCartItems,
} from "../frontend/utils/cartTotals";
import { buildWhatsAppOrderMessage } from "../frontend/utils/store";
import type { CartItem, CheckoutFormData } from "../frontend/types";

test("calculateDiscountPercentage returns consistent rounded percentage", () => {
  assert.equal(calculateDiscountPercentage(4200, 3500), 17);
  assert.equal(calculateDiscountPercentage(9900, 8500), 14);
  assert.equal(calculateDiscountPercentage(1000, 1000), undefined);
  assert.equal(calculateDiscountPercentage(undefined, 1000), undefined);
});

test("computeCartTotals keeps grossSubtotal - productDiscountTotal + shipping === finalTotal", () => {
  const items: Pick<CartItem, "price" | "quantity" | "totalPrice" | "product">[] = [
    {
      price: 350,
      quantity: 3,
      totalPrice: 1050,
      product: {
        id: "p1",
        slug: "cloro-liquido-10l",
        name: "Cloro Líquido 10L",
        description: "",
        price: 350,
        originalPrice: 420,
        categoryId: "3",
        images: [],
        inStock: true,
        badges: [],
      },
    },
    {
      price: 850,
      quantity: 1,
      totalPrice: 850,
      product: {
        id: "p2",
        slug: "detergente-enzimatico",
        name: "Detergente Enzimático 5L",
        description: "",
        price: 850,
        originalPrice: 990,
        categoryId: "2",
        images: [],
        inStock: true,
        badges: [],
      },
    },
    {
      price: 2100,
      quantity: 1,
      totalPrice: 2100,
      product: {
        id: "p3",
        slug: "desengrasante-industrial",
        name: "Desengrasante Industrial 20L",
        description: "",
        price: 2100,
        categoryId: "4",
        images: [],
        inStock: true,
        badges: [],
      },
    },
  ];

  const pickupTotals = computeCartTotals(items);
  assert.equal(pickupTotals.grossSubtotal, 4350);
  assert.equal(pickupTotals.productDiscountTotal, 350);
  assert.equal(pickupTotals.netSubtotal, 4000);
  assert.equal(pickupTotals.finalTotal, 4000);
  assert.equal(
    pickupTotals.grossSubtotal - pickupTotals.productDiscountTotal,
    pickupTotals.finalTotal,
  );

  const deliveryTotals = computeCartTotals(items, { shippingCost: 1500 });
  assert.equal(deliveryTotals.finalTotal, 5500);
});

test("reconcileCartItems refreshes stale 1/10 localStorage prices, presentations, and broken thumbnails", () => {
  const staleCart: CartItem[] = [
    {
      quantity: 2,
      selectedUnit: "Unidad",
      price: 350,
      totalPrice: 700,
      product: {
        id: "p1",
        slug: "cloro-liquido-10l",
        name: "Cloro viejo",
        description: "",
        price: 350,
        originalPrice: 420,
        categoryId: "3",
        images: ["/images/media_1790969435891.png"],
        inStock: true,
        badges: [],
      },
    },
  ];

  const reconciled = reconcileCartItems(
    staleCart,
    [
      {
        id: "p1",
        slug: "cloro-liquido-10l",
        name: "Cloro Líquido 10L",
        price: 3500,
        originalPrice: 4200,
        bulkPresentation: "Bidón 10 Litros",
        images: ["/images/products/bidon.svg"],
      },
    ],
    (url) => (url && !url.includes("/images/media_") ? url : "/images/products/bidon.svg"),
    "/images/products/placeholder.svg",
  );

  assert.equal(reconciled[0].price, 3500);
  assert.equal(reconciled[0].totalPrice, 7000);
  assert.equal(reconciled[0].product.originalPrice, 4200);
  assert.equal(reconciled[0].selectedUnit, "Bidón 10 Litros");
  assert.equal(reconciled[0].product.images[0], "/images/products/bidon.svg");
});

test("buildWhatsAppOrderMessage coordinates delivery via WhatsApp without requiring an address", () => {
  const checkoutData: CheckoutFormData = {
    orderNumber: "1050",
    customerName: "María Gómez",
    phone: "344215123456",
    deliveryType: "DELIVERY",
    paymentMethod: "EFECTIVO",
    finalTotal: 4000,
    shippingCost: 0,
  };
  const items: CartItem[] = [
    {
      quantity: 2,
      selectedUnit: "Bidón 5L",
      price: 2000,
      totalPrice: 4000,
      product: {
        id: "p1",
        slug: "lavandina-5l",
        name: "Lavandina 5L",
        description: "",
        price: 2000,
        categoryId: "1",
        images: [],
        inStock: true,
        badges: [],
      },
    },
  ];

  const message = buildWhatsAppOrderMessage(checkoutData, items, 4000, false);
  assert.ok(message.includes("Envío / cadete a coordinar por WhatsApp"));
  assert.ok(message.includes("A coordinar por WhatsApp"));
  assert.equal(message.includes("Dirección:"), false);
});
