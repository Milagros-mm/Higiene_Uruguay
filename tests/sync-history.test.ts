import test from "node:test";
import assert from "node:assert/strict";
import {
  MAX_SYNC_EVENTS_PER_RUN,
  mergeSyncEvents,
  SyncEventDetail,
} from "../backend/services/syncHistoryService";

function makeEvent(
  type: SyncEventDetail["type"],
  index: number,
  overrides: Partial<SyncEventDetail> = {},
): SyncEventDetail {
  return {
    type,
    sku: `SKU-${type}-${index}`,
    productId: `prod-${type}-${index}`,
    productName: `Producto ${type} ${index}`,
    whatHappened: `Evento ${type} ${index}`,
    why: "Motivo de prueba",
    actionRequired: "Ninguna acción",
    ...overrides,
  };
}

test("mergeSyncEvents sorts events by severity priority (ERROR > INTERRUPTED > SKIPPED > DEACTIVATED)", () => {
  const incoming: SyncEventDetail[] = [
    makeEvent("DEACTIVATED", 1),
    makeEvent("SKIPPED", 2),
    makeEvent("INTERRUPTED", 3),
    makeEvent("ERROR", 4),
  ];

  const result = mergeSyncEvents(null, 0, incoming);

  assert.equal(result.skippedCount, 0);
  assert.deepEqual(
    result.events.map((ev) => ev.type),
    ["ERROR", "INTERRUPTED", "SKIPPED", "DEACTIVATED"],
  );
});

test("mergeSyncEvents deduplicates identical events across existing and incoming batches", () => {
  const ev1 = makeEvent("DEACTIVATED", 10);
  const ev2 = makeEvent("ERROR", 20);

  const result = mergeSyncEvents([ev1], 0, [ev1, ev2, { ...ev2 }]);

  assert.equal(result.events.length, 2);
  assert.equal(result.skippedCount, 0);
  assert.deepEqual(
    result.events.map((ev) => ev.sku),
    ["SKU-ERROR-20", "SKU-DEACTIVATED-10"],
  );
});

test("mergeSyncEvents caps at 50 events, preserves critical errors over deactivations, and accumulates skippedCount", () => {
  const existingDeactivated = Array.from({ length: 45 }, (_, idx) =>
    makeEvent("DEACTIVATED", idx + 1),
  );
  const firstRun = mergeSyncEvents(null, 0, existingDeactivated);

  assert.equal(firstRun.events.length, 45);
  assert.equal(firstRun.skippedCount, 0);

  const incomingErrors = Array.from({ length: 10 }, (_, idx) => makeEvent("ERROR", idx + 1));
  const secondRun = mergeSyncEvents(firstRun.events, firstRun.skippedCount, incomingErrors);

  assert.equal(secondRun.events.length, MAX_SYNC_EVENTS_PER_RUN);
  assert.equal(secondRun.skippedCount, 5);
  assert.equal(secondRun.events.filter((ev) => ev.type === "ERROR").length, 10);
  assert.equal(secondRun.events.filter((ev) => ev.type === "DEACTIVATED").length, 40);

  const incomingSkipped = Array.from({ length: 3 }, (_, idx) => makeEvent("SKIPPED", idx + 1));
  const thirdRun = mergeSyncEvents(secondRun.events, secondRun.skippedCount, incomingSkipped);

  assert.equal(thirdRun.events.length, MAX_SYNC_EVENTS_PER_RUN);
  assert.equal(thirdRun.skippedCount, 8);
  assert.equal(thirdRun.events.filter((ev) => ev.type === "ERROR").length, 10);
  assert.equal(thirdRun.events.filter((ev) => ev.type === "SKIPPED").length, 3);
  assert.equal(thirdRun.events.filter((ev) => ev.type === "DEACTIVATED").length, 37);
});

test("mergeSyncEvents handles malformed existing JSON and negative skippedCount safely", () => {
  const invalidExisting = [{ invalid: true }, null, "bad-entry", makeEvent("SKIPPED", 1)];
  const result = mergeSyncEvents(invalidExisting, -4, []);

  assert.equal(result.events.length, 1);
  assert.equal(result.events[0]?.sku, "SKU-SKIPPED-1");
  assert.equal(result.skippedCount, 0);
});
