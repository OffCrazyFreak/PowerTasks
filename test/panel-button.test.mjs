import assert from "node:assert/strict";
import { test } from "node:test";

test("a sidebar object without open(), as in Opera, leaves the button on Chrome's side panel", async () => {
  const opened = [];

  globalThis.browser = { sidebarAction: { setPanel() {} } };
  globalThis.chrome = {
    sidePanel: { open: async (where) => opened.push(where) },
    windows: { getCurrent: async () => ({ id: 7 }) },
  };
  globalThis.document = { createElement: () => ({ setAttribute() {}, append() {} }) };
  globalThis.window = { close() {} };
  const { panelButton } = await import("../extension/pages/views/panel-button.js");

  await panelButton().onclick();

  assert.deepEqual(opened, [{ windowId: 7 }]);
});
