import test from "node:test";
import assert from "node:assert/strict";
import {
  computeWholesaleRetailReferenceTotal,
  formatWholesaleWhatsAppLine,
  hasWholesaleImmediateStock,
  MAX_WHOLESALE_QUANTITY,
  normalizeWholesaleQuantity,
  tracksProductStock,
} from "../frontend/utils/wholesale";

test("hasWholesaleImmediateStock detects non-bulk products with zero, negative, or missing stock", () => {
  assert.equal(
    hasWholesaleImmediateStock({ esSuelto: false, stock: 0, stockSinDato: false }),
    false,
  );
  assert.equal(
    hasWholesaleImmediateStock({ esSuelto: false, stock: -3, stockSinDato: true }),
    false,
  );
  assert.equal(
    hasWholesaleImmediateStock({ esSuelto: false, stock: 5, stockSinDato: true }),
    false,
  );
  assert.equal(
    hasWholesaleImmediateStock({ esSuelto: false, stock: 1, stockSinDato: false }),
    true,
  );
});

test("hasWholesaleImmediateStock treats bulk products the same as regular products", () => {
  assert.equal(tracksProductStock({ esSuelto: true, controlarStock: false }), true);
  assert.equal(tracksProductStock({ esSuelto: true, controlarStock: true }), true);
  assert.equal(hasWholesaleImmediateStock({ esSuelto: true, stock: 0, stockSinDato: true }), false);
  assert.equal(
    hasWholesaleImmediateStock({ esSuelto: true, stock: -1, stockSinDato: true }),
    false,
  );
  assert.equal(
    hasWholesaleImmediateStock({
      esSuelto: true,
      controlarStock: false,
      stock: 0,
      stockSinDato: false,
    }),
    false,
  );
  assert.equal(
    hasWholesaleImmediateStock({
      esSuelto: true,
      controlarStock: false,
      stock: 100,
      stockSinDato: false,
    }),
    true,
  );
});

test("formatWholesaleWhatsAppLine marks bulk as informative without hiding stock status", () => {
  assert.equal(
    formatWholesaleWhatsAppLine({
      name: "Palo de escoba",
      presentation: "1.20 m",
      quantity: 30,
      isBulk: false,
      hasImmediateStock: false,
    }),
    "• *30x* Palo de escoba (1.20 m) [Sin stock inmediato: consultar disponibilidad]",
  );
  assert.equal(
    formatWholesaleWhatsAppLine({
      name: "Lavandina",
      quantity: 10,
      isBulk: true,
      hasImmediateStock: false,
    }),
    "• *10x* Lavandina [Suelto] [Sin stock inmediato: consultar disponibilidad]",
  );
  assert.equal(
    formatWholesaleWhatsAppLine({
      name: "Lavandina",
      quantity: 10,
      isBulk: true,
      hasImmediateStock: true,
    }),
    "• *10x* Lavandina [Suelto]",
  );
  assert.equal(
    formatWholesaleWhatsAppLine({
      name: "Detergente",
      quantity: 5,
      isBulk: false,
      hasImmediateStock: true,
    }),
    "• *5x* Detergente",
  );
});

test("normalizeWholesaleQuantity clamps values into valid positive range", () => {
  assert.equal(normalizeWholesaleQuantity(30), 30);
  assert.equal(normalizeWholesaleQuantity(30.9), 30);
  assert.equal(normalizeWholesaleQuantity(0), 1);
  assert.equal(normalizeWholesaleQuantity(-5), 1);
  assert.equal(normalizeWholesaleQuantity(Number.NaN), 1);
  assert.equal(normalizeWholesaleQuantity(MAX_WHOLESALE_QUANTITY + 500), MAX_WHOLESALE_QUANTITY);
});

test("computeWholesaleRetailReferenceTotal sums rounded retail line totals", () => {
  assert.equal(
    computeWholesaleRetailReferenceTotal([
      { retailUnitPrice: 1500, quantity: 30 },
      { retailUnitPrice: 2250, quantity: 2 },
      { retailUnitPrice: 0, quantity: 5 },
    ]),
    49500,
  );
  assert.equal(computeWholesaleRetailReferenceTotal([]), 0);
});
