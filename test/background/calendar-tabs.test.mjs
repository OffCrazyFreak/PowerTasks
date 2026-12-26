import assert from "node:assert/strict";
import { test } from "node:test";
import { attachCalendarTabs } from "../../extension/background/calendar-tabs.js";

test("install and update attach the packaged loader only to open Calendar pages", async () => {
  const calls = [];
  const api = {
    tabs: { query: async (query) => {
      assert.deepEqual(query, { url: "https://calendar.google.com/*" });
      return [{ id: 1 }, { id: 2, discarded: true }, { id: 3 }, { id: 4, frozen: true }];
    } },
    scripting: { executeScript: async (options) => {
      calls.push(options);
      if (options.target.tabId === 1) throw new Error("tab closed");
    } },
  };

  await attachCalendarTabs("chrome_update", api);
  assert.deepEqual(calls, []);
  for (const reason of ["install", "update"]) {
    calls.length = 0;
    await attachCalendarTabs(reason, api);
    assert.deepEqual(calls, [1, 3, 4].map((tabId) => ({ target: { tabId }, files: ["content/loader.js"] })));
  }
});

test("the loader waits for the old styles to leave and only starts once", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const loader = readFileSync(new URL("../../extension/content/loader.js", import.meta.url), "utf8");
  const previous = { isConnected: true };
  const events = [];
  let changed;
  const context = {
    Event,
    setTimeout, clearTimeout,
    location: { origin: "https://calendar.google.com" },
    document: {
      addEventListener() {}, removeEventListener() {},
      dispatchEvent: (event) => events.push(event.type),
      getElementById: () => previous,
    },
    MutationObserver: class {
      constructor(callback) { changed = callback; }
      observe() {}
      disconnect() { events.push("disconnected"); }
    },
    chrome: { runtime: { id: null } },
  };

  runInNewContext(loader, context);
  runInNewContext(loader, context);
  changed();
  assert.deepEqual(events, ["powertasks-attach"]);
  previous.isConnected = false;
  changed();
  assert.deepEqual(events, ["powertasks-attach", "disconnected"]);
});

test("an update during the first read recovers once visible, even after a data push", async () => {
  const { readFileSync } = await import("node:fs");
  const { runInNewContext } = await import("node:vm");
  const loader = readFileSync(new URL("../../extension/content/loader.js", import.meta.url), "utf8");
  const styles = new Map();
  let changed;
  let visibility;
  let recover;
  let moved = true;
  let imports = 0;

  for (const id of ["powertasks-page", "powertasks-colours"]) {
    styles.set(id, {
      tagName: "STYLE", textContent: "body {}", isConnected: true,
      remove() {
        this.isConnected = false;
        styles.delete(id);
        changed();
      },
    });
  }

  const context = {
    Event,
    location: { origin: "https://calendar.google.com" },
    document: {
      dispatchEvent() {},
      getElementById: (id) => styles.get(id),
      querySelector: () => moved,
      visibilityState: "hidden",
      addEventListener(name, callback) { visibility = callback; },
      removeEventListener() { visibility = null; },
    },
    setTimeout(callback) { recover = callback; },
    clearTimeout() { recover = null; },
    MutationObserver: class {
      constructor(callback) { changed = callback; }
      observe() {}
      disconnect() {}
    },
    chrome: { runtime: { id: "new", getURL: (path) => path } },
    load(path) { assert.equal(path, "content/main.js"); imports++; },
  };

  runInNewContext(loader.replace("import(", "load("), context);
  assert.equal(recover, null);
  context.document.visibilityState = "visible";
  visibility();
  recover();
  assert.equal(styles.size, 2);
  moved = false;
  visibility();
  recover();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(styles.size, 0);
  assert.equal(visibility, null);
  assert.equal(imports, 1);
});
