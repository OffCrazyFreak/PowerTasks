import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { EDITOR_FIELDS } from "../extension/content/task-fields.js";
import { GOOGLE_FIELDS, OWN_FIELDS } from "../extension/shared/task-fields.js";

const folder = new URL("../extension/", import.meta.url);
const read = (file) => readFileSync(new URL(file, folder), "utf8");

// Files outside ui/ that may build one of these controls, each with the reason why.
const ALLOWED = {};

// A select, a date field or a colour field, in markup or built in code.
const CONTROL = /<select\b|type\s*[=:]\s*["'](?:date|color)["']|(?:element|createElement)\(\s*["']select["']/;

test("selects, date fields and colour fields are only built in ui/", () => {
  const found = readdirSync(folder, { recursive: true })
    .filter((file) => /\.(js|html)$/.test(file) && !file.startsWith("ui/") && !(file in ALLOWED))
    .filter((file) => CONTROL.test(read(file)));

  assert.deepEqual(found, [], "use the control in extension/ui/ instead, so every surface changes together");
});

test("the New task window and Calendar's editor offer the same task fields", () => {
  const offered = [...read("pages/add.html").matchAll(/data-field="(\w+)"/g)].map(([, field]) => field);

  assert.deepEqual(Object.keys(EDITOR_FIELDS).sort(), Object.keys(OWN_FIELDS).sort());
  assert.deepEqual(offered.sort(), [...GOOGLE_FIELDS, ...Object.keys(EDITOR_FIELDS)].sort());
});
