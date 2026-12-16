import test from "node:test";
import assert from "node:assert/strict";
import {
  computeWholesaleRetailReferenceTotal,
  isWholesaleProductAvailable,
  MAX_WHOLESALE_QUANTITY,
  normalizeWholesaleQuantity,
} from "../frontend/utils/wholesale";

test("isWholesaleProductAvailable blocks non-bulk products with zero, negative, or missing stock", () => {
  assert.equal(
    isWholesaleProductAvailable({ esSuelto: false, stock: 0, stockSinDato: false }),
    false,
  );
  assert.equal(
    isWholesaleProductAvailable({ esSuelto: false, stock: -3, stockSinDato: true }),
    false,
  );
  assert.equal(
    isWholesaleProductAvailable({ esSuelto: false, stock: 5, stockSinDato: true }),
    false,
  );
  assert.equal(
    isWholesaleProductAvailable({ esSuelto: false, stock: 1, stockSinDato: false }),
    true,
  );
});

test("isWholesaleProductAvailable always allows bulk products regardless of stock", () => {
  assert.equal(isWholesaleProductAvailable({ esSuelto: true, stock: 0, stockSinDato: true }), true);
  assert.equal(
    isWholesaleProductAvailable({ esSuelto: true, stock: -1, stockSinDato: true }),
    true,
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
