import assert from "node:assert/strict";
import { test } from "node:test";

import { mergeReads } from "../extension/background/merge-tasks.js";

const stored = { a: { list: "1", title: "A" }, b: { list: "1", title: "B" }, c: { list: "gone", title: "C" } };

test("an incremental read adds, updates and deletes", () => {
  const items = [{ id: "a", deleted: true }, { id: "b", title: "B2", status: "completed" }, { id: "d", title: "D" }];
  const merged = mergeReads(stored, [{ list: "1", items, isFull: false }]);

  assert.deepEqual(Object.keys(merged), ["b", "d"]);
  assert.equal(merged.b.done, true);
});

test("a moved task stays in its new list", () => {
  const merged = mergeReads(stored, [
    { list: "2", items: [{ id: "a", title: "A" }], isFull: false },
    { list: "1", items: [{ id: "a", deleted: true }], isFull: false },
  ]);

  assert.equal(merged.a.list, "2");
  assert.equal(merged.b.list, "1");
});

test("a full read drops what is no longer there", () => {
  assert.deepEqual(mergeReads(stored, [{ list: "1", items: [], isFull: true }]), {});
});

test("a task assigned in Docs or Chat is remembered as such", () => {
  const items = [{ id: "a", assignmentInfo: { surfaceType: "DOCUMENT" } }, { id: "b" }];
  const merged = mergeReads({}, [{ list: "1", items, isFull: true }]);

  assert.equal(merged.a.isAssigned, true);
  assert.equal("isAssigned" in merged.b, false);
});

test("the planned day and the deadline are kept apart", () => {
  const item = { id: "e", due: "2026-05-01T00:00:00.000Z", deadline: { date: { year: 2026, month: 5, day: 9 } } };
  const { e } = mergeReads({}, [{ list: "1", items: [item], isFull: true }]);

  assert.equal(e.due, "2026-05-01");
  assert.equal(e.deadline, "2026-05-09");
});

test("manual moves keep Tuesday through Friday and reset when returned", async () => {
  const { changedOrigins } = await import("../extension/background/merge-tasks.js");
  const task = day => ({ t: { webId: "web", due: "2026-12-" + day } });
  const first = changedOrigins(task(22), task(24), {});
  const next = changedOrigins(task(24), task(25), first);
  assert.deepEqual(next.web, { from: "2026-12-22", to: "2026-12-25" });
  assert.deepEqual(changedOrigins(task(25), task(22), next), {});
  assert.deepEqual(changedOrigins(task(25), task(21), next), {});
  assert.equal(changedOrigins({}, task(25), {}), null);
});

test("a return before Tuesday followed by a quick forward drag starts on Monday", async () => {
  const { changedOrigins } = await import("../extension/background/merge-tasks.js");
  const task = { t: { webId: "web", due: "2026-12-25" } };
  const saved = { web: { from: "2026-12-22", to: "2026-12-25" } };
  const move = { from: "2026-12-21", to: "2026-12-25" };
  const fresh = { t: { ...task.t } };
  assert.equal(changedOrigins(task, task, saved, [["t", move]]), null);
  assert.deepEqual(changedOrigins(task, fresh, saved, [["t", move]]), { web: move });
  assert.equal(changedOrigins(task, fresh, saved, [["t", { ...move, to: "2026-12-26" }]]), null);
});
