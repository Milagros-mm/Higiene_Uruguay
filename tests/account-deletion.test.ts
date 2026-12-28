import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateAccountDeletionEligibility,
  isBlockingOrderStatus,
} from "../backend/services/accountDeletionService";
import { formatHoursLines } from "../frontend/utils/store";

test("isBlockingOrderStatus blocks pending or in-progress orders and allows closed ones", () => {
  assert.equal(isBlockingOrderStatus("PENDIENTE"), true);
  assert.equal(isBlockingOrderStatus("Pendiente"), true);
  assert.equal(isBlockingOrderStatus("Confirmado"), true);
  assert.equal(isBlockingOrderStatus("En preparación"), true);
  assert.equal(isBlockingOrderStatus("Listo para retirar o enviar"), true);
  assert.equal(isBlockingOrderStatus(""), true);

  assert.equal(isBlockingOrderStatus("Entregado"), false);
  assert.equal(isBlockingOrderStatus("entregado"), false);
  assert.equal(isBlockingOrderStatus("Cancelado"), false);
  assert.equal(isBlockingOrderStatus("CANCELADO"), false);
});

test("evaluateAccountDeletionEligibility blocks admin roles and active orders", () => {
  const adminRes = evaluateAccountDeletionEligibility({
    role: "ADMIN",
    activeOrdersCount: 0,
  });
  assert.equal(adminRes.allowed, false);
  assert.equal(adminRes.code, "ADMIN_PROTECTED");

  const superAdminRes = evaluateAccountDeletionEligibility({
    role: "SUPER_ADMIN",
    activeOrdersCount: 0,
  });
  assert.equal(superAdminRes.allowed, false);
  assert.equal(superAdminRes.code, "ADMIN_PROTECTED");

  const pendingRes = evaluateAccountDeletionEligibility({
    role: "CUSTOMER",
    activeOrdersCount: 2,
  });
  assert.equal(pendingRes.allowed, false);
  assert.equal(pendingRes.code, "PENDING_ORDERS");

  const okRes = evaluateAccountDeletionEligibility({
    role: "CUSTOMER",
    activeOrdersCount: 0,
  });
  assert.equal(okRes.allowed, true);
});

test("formatHoursLines normalizes store hours into clean day blocks", () => {
  const lines = formatHoursLines(
    "Lun a Vie: 8:30–12:30 y 16:30–20:00 hs | Sáb: 9:00–12:30 y 17:00–20:00 hs",
  );
  assert.deepEqual(lines, [
    "Lun a Vie: 8:30 a 12:30 · 16:30 a 20:00",
    "Sáb: 9:00 a 12:30 · 17:00 a 20:00",
  ]);
});
