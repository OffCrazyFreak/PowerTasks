import assert from "node:assert/strict";
import { test } from "node:test";

import { createActions } from "../extension/pages/actions.js";
import { latestOnly } from "../extension/pages/latest.js";
import { retry } from "../extension/shared/retry.js";
import { redraw } from "../extension/ui/controls.js";

test("a background change redraws only for shown data", () => {
  let listener;
  let draws = 0;

  globalThis.chrome = { storage: { onChanged: { addListener: (added) => { listener = added; } } } };
  createActions({ draw: () => { draws += 1; }, showError() {} });

  listener({ somethingElse: {} }, "local");
  listener({ tasks: {} }, "session");
  assert.equal(draws, 0);

  listener({ sync: {} }, "local");
  assert.equal(draws, 1);
});

test("a redraw waits for an open menu to close, and keeps only the newest", () => {
  let isOpen = true;
  let close;
  const container = {
    querySelector: () => (isOpen ? { addEventListener: (name, listener) => { close = listener; } } : null),
    cloneNode: () => ({ append: (...nodes) => drawn.push(...nodes), childNodes: [] }),
    childNodes: [],
  };
  const drawn = [];

  globalThis.document = {};
  redraw(container, "older");
  redraw(container, "newer");
  assert.deepEqual(drawn, []);

  isOpen = false;
  close();
  assert.deepEqual(drawn, ["newer"]);
});

test("an older redraw that finishes late is dropped", async () => {
  const releases = [];
  const shown = [];
  const draw = latestOnly(() => new Promise((resolve) => releases.push(resolve)), (data) => shown.push(data));
  const [first, second] = [draw(), draw()];

  releases[1]("new");
  releases[0]("old");
  await Promise.all([first, second]);

  assert.deepEqual(shown, ["new"]);
});

test("a failed first question is asked again", async () => {
  let calls = 0;
  const answer = await retry(async () => {
    calls += 1;
    if (calls < 3) throw new Error("worker waking");

    return "data";
  }, { delays: [1] });

  assert.equal(answer, "data");
});
