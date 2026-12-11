import assert from "node:assert/strict";
import test from "node:test";
import { applyBestDiscount } from "../backend/services/discountUtils";
import { computeVisualStock } from "../backend/services/stockAvailability";

test("applyBestDiscount picks the lowest valid price across product and category discounts", () => {
  const result = applyBestDiscount(1000, "prod-1", "cat-1", [
    { targetType: "CATEGORY", targetId: "cat-1", type: "PERCENTAGE", value: 10 },
    { targetType: "PRODUCT", targetId: "prod-1", type: "FIXED_PRICE", value: 750 },
  ]);

  assert.equal(result.finalPrice, 750);
  assert.equal(result.compareAtPrice, 1000);
  assert.equal(result.discountPercentage, 25);
});

test("applyBestDiscount caps percentage discount at 95% and ignores unrelated targets", () => {
  const result = applyBestDiscount(2000, "prod-2", "cat-2", [
    { targetType: "PRODUCT", targetId: "prod-other", type: "PERCENTAGE", value: 50 },
    { targetType: "CATEGORY", targetId: "cat-2", type: "PERCENTAGE", value: 120 },
  ]);

  assert.equal(result.finalPrice, 100);
  assert.equal(result.discountPercentage, 95);
});

test("computeVisualStock subtracts pending orders only when trackStock is enabled", () => {
  const untracked = computeVisualStock(0, false, 5);
  assert.equal(untracked.inStock, true);
  assert.equal(untracked.availableStock, 0);

  const trackedAvailable = computeVisualStock(10, true, 3);
  assert.equal(trackedAvailable.availableStock, 7);
  assert.equal(trackedAvailable.inStock, true);

  const trackedExhausted = computeVisualStock(4, true, 6);
  assert.equal(trackedExhausted.availableStock, 0);
  assert.equal(trackedExhausted.inStock, false);
});
