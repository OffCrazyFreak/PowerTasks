import assert from "node:assert/strict";
import { test } from "node:test";

import { withRemembered } from "../extension/background/chip-memory.js";
import { resolveChips } from "../extension/shared/task-index.js";

test("a copy keeps its list after the task it was matched to is deleted", async () => {
  const saved = {};

  globalThis.chrome = { storage: { local: { get: async () => saved, set: async (values) => Object.assign(saved, values) } } };
  const chips = [{ key: "tasks_copy" }, { key: "tasks_never" }];

  await withRemembered(chips, { tasks_copy: { id: "a", isCopy: true } }, { a: { list: "l" } });
  const found = await withRemembered(chips, {}, {});

  assert.deepEqual(found, { tasks_copy: { list: "l", isCopy: true } });
  const { matched } = resolveChips(chips, { byForm: new Map(), byId: new Map(), byTitle: new Map(Object.entries(found)) });

  assert.equal(matched.get("tasks_copy").list, "l");
  assert.equal(matched.size, 1);
});

test("two tabs asking at once both have their chips remembered", async () => {
  const saved = {};

  globalThis.chrome = { storage: { local: { get: async () => structuredClone(saved), set: async (values) => Object.assign(saved, values) } } };
  const tasks = { a: { list: "l" }, b: { list: "m" } };

  await Promise.all([
    withRemembered([{ key: "one" }], { one: { id: "a" } }, tasks),
    withRemembered([{ key: "two" }], { two: { id: "b" } }, tasks),
  ]);
  assert.deepEqual(saved.chipLists, { one: "l", two: "m" });
});
