import assert from "node:assert/strict";
import { test } from "node:test";

import { readOverview, readPageData, readTaskViews, writeWithOrigins } from "../extension/background/store.js";
import { TERMS } from "../extension/shared/terms.js";

test("Calendar gets the tasks, with the first planned day of a moved one", async () => {
  const saved = {
    tasks: { a: { list: "l", due: "2026-05-10", deadline: "", done: false, webId: "w" } },
    firstDays: { w: { from: "2026-05-08", to: "2026-05-10" } },
    sync: { fullAt: 1 },
  };

  globalThis.chrome = {
    storage: { local: { get: async (keys) => Object.fromEntries([keys].flat().map((key) => [key, saved[key]]).filter(([, value]) => value)) } },
  };

  const { tasks } = await readPageData();

  assert.equal(tasks[0].since, "2026-05-08");
  saved.settings = { showFirstDay: false };
  assert.equal((await readPageData()).tasks[0].since, "2026-05-08");
});

test("signed-in people are told of new terms until they have seen them", async () => {
  const cases = [[{ refreshToken: "r" }, true], [{ refreshToken: "r", seenTerms: "2025-01-01" }, true], [{ refreshToken: "r", seenTerms: TERMS }, false], [{}, false]];

  for (const [saved, expected] of cases) {
    globalThis.chrome = { storage: { local: { get: async () => saved } } };
    assert.equal((await readOverview()).hasNewTerms, expected);
  }
});

test("the menu knows which tasks were assigned", async () => {
  const saved = { tasks: { a: { list: "l", title: "A", isAssigned: true } } };

  globalThis.chrome = { storage: { local: { get: async () => saved } } };
  assert.equal((await readTaskViews()).tasks[0].isAssigned, true);
});

test("the popup shows only dates from moves still matching the task", async () => {
  const saved = {
    tasks: { a: { webId: "w", due: "2026-05-10" } },
    firstDays: { w: { from: "2026-05-05", to: "2026-05-10" } },
  };
  globalThis.chrome = { storage: { local: { get: async () => saved } } };
  const day = async () => (await readTaskViews()).tasks[0].since;

  assert.equal(await day(), "2026-05-05");
  saved.settings = { showFirstDay: false };
  assert.equal(await day(), "");
  saved.settings.showFirstDay = true;
  saved.tasks.a.due = "2026-05-11";
  assert.equal(await day(), "");
});

test("overlapping history writes keep both tasks", async () => {
  let saved = {};
  globalThis.chrome = { storage: { local: {
    get: async () => ({ firstDays: { ...saved } }),
    set: async ({ firstDays }) => { saved = firstDays; },
  } } };
  await Promise.all(["a", "b"].map(id => writeWithOrigins(days => ({
    firstDays: { ...days, [id]: "2026-12-22" },
  }))));
  assert.deepEqual(saved, { a: "2026-12-22", b: "2026-12-22" });
});

test("switching accounts waits for a pending history write and removes both kinds of history", async () => {
  const { forgetMovesOfAnotherAccount } = await import("../extension/background/auth.js");
  const saved = { lists: [{ id: "new" }], firstDays: { old: "2026-12-22" }, pendingOrigins: { a: {} } };
  let release;
  const blocked = new Promise(resolve => { release = resolve; });
  globalThis.chrome = { storage: { local: {
    get: async () => structuredClone(saved),
    set: async values => { await blocked; Object.assign(saved, values); },
    remove: async keys => keys.forEach(key => delete saved[key]),
  } } };

  const write = writeWithOrigins(firstDays => ({ firstDays }));
  const cleanup = forgetMovesOfAnotherAccount([{ id: "old" }]);
  await new Promise(resolve => setImmediate(resolve));
  release();
  await Promise.all([write, cleanup]);
  assert.deepEqual(saved, { lists: [{ id: "new" }] });
});
