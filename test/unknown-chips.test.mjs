import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";

import { createUnknownChips } from "../extension/content/unknown-chips.js";

const chip = (key) => ({ key, kind: "task", element: { closest: () => null, getAttribute: () => null, textContent: key } });

const settle = () => new Promise((resolve) => { setImmediate(resolve); });

// A clock moved by hand: on the real one a busy computer could outrun the queue.
beforeEach(() => {
  mock.timers.reset();
  mock.timers.enable({ apis: ["setTimeout"] });
});

async function pass(milliseconds) {
  for (let passed = 0; passed < milliseconds; passed += 1) {
    // Lets everything already due finish before time moves on.
    await settle();
    mock.timers.tick(1);
  }
  await settle();
}

function fakeBackground(answers) {
  const sent = [];

  globalThis.document = { documentElement: { lang: "en" } };
  globalThis.chrome = {
    runtime: {
      sendMessage: async (message) => {
        sent.push(message);
        await settle();

        return answers(message);
      },
    },
  };

  return sent;
}

const reads = (sent) => sent.filter(({ type }) => type === "refresh").length;

test("chips added during a read are handled one batch at a time", async () => {
  const sent = fakeBackground(({ type }) => ({ data: type === "refresh" ? 0 : {} }));
  const unknown = createUnknownChips({ onSettled() {} });

  unknown.add([chip("a")]);
  unknown.add([chip("b")]);
  unknown.add([chip("c")]);
  await pass(50);

  assert.equal(reads(sent), 2);
  assert.equal(unknown.lostAmong([chip("a"), chip("b"), chip("c")]).length, 3);
});

test("a wait leaves one timer, however many chips arrive", async () => {
  let waits = 1;
  const sent = fakeBackground(({ type }) => ({ data: type === "refresh" ? (waits-- > 0 ? 20 : 0) : {} }));
  const unknown = createUnknownChips({ onSettled() {} });

  unknown.add([chip("a")]);
  await pass(5);
  unknown.add([chip("b")]);
  await pass(5);
  assert.equal(reads(sent), 1);
  await pass(60);

  assert.equal(reads(sent), 2);
});

test("queued chips still run after a failed batch", async () => {
  let failures = 1;
  fakeBackground(({ type }) => (type === "refresh" && failures-- > 0 ? { error: "offline" } : { data: type === "refresh" ? 0 : {} }));
  const unknown = createUnknownChips({ onSettled() {} });

  unknown.add([chip("a")]);
  unknown.add([chip("b")]);
  await pass(50);

  assert.deepEqual(unknown.lostAmong([chip("a"), chip("b")]).map(({ key }) => key), ["b"]);
});

test("a title-only chip is matched again when tasks change", async () => {
  let found = {};
  fakeBackground(({ type }) => ({ data: type === "refresh" ? 0 : found }));
  const unknown = createUnknownChips({ onSettled() {} });

  unknown.add([chip("a")]);
  await pass(30);
  found = { a: "task1" };
  await unknown.rematch();

  assert.equal(unknown.byTitle.get("a"), "task1");
});

test("the fresh read removes a match the saved tasks got wrong", async () => {
  let matches = 0;
  fakeBackground(({ type }) => ({ data: type === "refresh" ? 0 : matches++ ? {} : { a: { id: "task1" } } }));
  const unknown = createUnknownChips({ onSettled() {} });

  unknown.add([chip("a")]);
  await pass(30);

  assert.equal(unknown.byTitle.has("a"), false);
});

test("renaming a chip during the fresh lookup drops its cached task", async () => {
  const item = chip("a");
  let matches = 0;
  fakeBackground(({ type }) => {
    if (type === "refresh") return { data: 0 };
    if (++matches === 2) item.element.textContent = "changed";
    return { data: { a: { id: matches > 2 ? "new" : "old" } } };
  });
  const unknown = createUnknownChips({ onSettled() {} });
  unknown.add([item]);
  await pass(20);
  assert.equal(unknown.byTitle.has("a"), false);
  unknown.add([item]);
  await pass(20);
  assert.equal(unknown.byTitle.get("a").id, "new");
});

test("a replacement chip cannot borrow the cached task during refresh", async () => {
  let resume;
  const waiting = new Promise(resolve => { resume = resolve; });
  fakeBackground(async ({ type, chips }) => {
    if (type === "refresh") {
      await waiting;
      return { data: 0 };
    }
    return { data: { a: { id: chips[0].text } } };
  });
  const unknown = createUnknownChips({ onSettled() {} });
  unknown.add([chip("a")]);
  await pass(5);
  assert.equal(unknown.byTitle.get("a").id, "a");
  const next = chip("a");
  next.element.textContent = "replacement";
  unknown.invalidate([next], ["replacement"]);
  assert.equal(unknown.byTitle.has("a"), false);
  unknown.add([next]);
  resume();
  await pass(20);
  assert.equal(unknown.byTitle.get("a").id, "replacement");
});

test("an offline refresh keeps a valid cached match until the label changes", async () => {
  fakeBackground(({ type }) => type === "refresh" ? { error: "offline" } : { data: { a: { id: "saved" } } });
  const unknown = createUnknownChips({ onSettled() {} });
  const item = chip("a");
  unknown.add([item]);
  await pass(20);
  assert.equal(unknown.byTitle.get("a").id, "saved");
  unknown.invalidate([item], ["changed"]);
  assert.equal(unknown.byTitle.has("a"), false);
});
