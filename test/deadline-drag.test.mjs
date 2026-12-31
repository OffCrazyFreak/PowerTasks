import assert from "node:assert/strict";
import { test } from "node:test";

import { watchDeadlineDrag } from "../extension/content/deadline-drag.js";

// Only what a drag asks of the page: one chip, and two days side by side.
function fakePage() {
  const listeners = {};
  const added = [];
  const node = (extra = {}) => ({
    style: {}, classList: { add: () => {} }, isConnected: true,
    append: () => {}, remove() { this.isConnected = false; }, setAttribute: () => {}, removeAttribute: () => {}, addEventListener(name, handle) { this[`on${name}`] = handle; },
    ...extra,
  });
  const day = (date, left) => node({ dataset: { datekey: String((2027 - 1970) * 512 + 32 + date) },
    getBoundingClientRect: () => ({ left, right: left + 100, top: 0, bottom: 100, height: 100 }) });
  const attributes = new Set();
  const chip = node({
    getAttribute: () => "tasks_/dl_sample", hasAttribute: (name) => attributes.has(name),
    setAttribute: (name) => attributes.add(name), removeAttribute: (name) => attributes.delete(name),
    getBoundingClientRect: () => ({ left: 10, top: 10, width: 80, height: 20 }),
    closest: () => chip, cloneNode: () => node(),
  });
  const onGrid = { closest: (selector) => (selector.includes("main") ? {} : null) };

  globalThis.window = { addEventListener: (name, handle) => (listeners[name] ??= []).push(handle), removeEventListener: () => {} };
  globalThis.getComputedStyle = () => ({ font: "" });
  globalThis.document = {
    documentElement: node(), body: node({ append: (child) => added.push(child) }), elementFromPoint: () => onGrid,
    querySelector: () => null, querySelectorAll: () => [day(1, 0), day(2, 100)],
    createElement: () => { const element = node({ children: [] }); element.append = (...children) => element.children.push(...children); return element; },
    createTextNode: (text) => text,
  };

  const fire = (name, x = 50) => listeners[name].forEach((handle) => handle({
    target: chip, button: 0, buttons: 1, clientX: x, clientY: 20, preventDefault: () => {}, stopImmediatePropagation: () => {},
  }));
  const drag = (to) => {
    fire("mousedown", 10);
    fire("mousemove", to);
    fire("mouseup", to);
  };

  return { chip, added, attributes, drag, fire };
}

const settled = () => new Promise((resolve) => setImmediate(resolve));

test("a later drag starts from the saved deadline, even before a fresh read", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout", "Date"] });
  const page = fakePage();
  const task = { id: "a", deadline: "2027-01-01" };
  const saved = [];
  watchDeadlineDrag({ signal: new AbortController().signal, findTask: () => task, save: async (id, day) => saved.push(day) });

  page.drag(150);
  await settled();
  t.mock.timers.tick(6000);
  page.drag(50);
  await settled();

  assert.deepEqual(saved, ["2027-01-02", "2027-01-01"]);
});

test("a save that ends after removal adds nothing to the page", async () => {
  const page = fakePage();
  const teardown = new AbortController();
  watchDeadlineDrag({ signal: teardown.signal, findTask: () => ({ id: "a", deadline: "2027-01-01" }), save: async () => {} });

  page.drag(150);
  const before = page.added.length;
  teardown.abort();
  await settled();

  assert.equal(page.added.length, before);
  assert.equal(page.attributes.size, 0);
});

// Saves that end when the test says, well or badly.
function heldSaves() {
  const saved = [];
  const running = [];
  const save = (id, day) => new Promise((resolve, reject) => {
    saved.push(day);
    running.push({ resolve, reject });
  });

  return { saved, running, save };
}

for (const fails of [false, true]) {
  test(`no drag starts while Undo is ${fails ? "failing" : "saving"}, and the next starts from where it left`, async (t) => {
    t.mock.timers.enable({ apis: ["setInterval", "setTimeout", "Date"] });
    const page = fakePage();
    let task = { id: "a", deadline: "2027-01-01" };
    const { saved, running, save } = heldSaves();
    watchDeadlineDrag({ signal: new AbortController().signal, findTask: () => task, save });

    page.drag(150);
    running[0].resolve();
    await settled();
    t.mock.timers.tick(6000);
    page.added.findLast((node) => node.children).children[1].onclick();
    // Fresh data arrives while Undo is saving, with the day it is undoing.
    task = { id: "a", deadline: "2027-01-02" };
    page.drag(150);
    assert.equal(saved.length, 2);

    if (fails) running[1].reject(new Error("no"));
    else running[1].resolve();
    await settled();
    page.drag(fails ? 50 : 150);

    assert.deepEqual(saved, ["2027-01-02", "2027-01-01", fails ? "2027-01-01" : "2027-01-02"]);
  });
}
