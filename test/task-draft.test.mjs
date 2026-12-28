import assert from "node:assert/strict";
import { test } from "node:test";

import { createDraft, withDraft } from "../extension/content/task-draft.js";

const settings = { taskColours: {}, priorities: { a: "low" } };
const task = { id: "a", list: "l1", deadline: "" };

function open() {
  const saved = [];
  const draft = createDraft({ save: (id, values) => saved.push([id, values]), onChange: () => {} });

  draft.start("a");
  draft.set("colour", "#123456");
  draft.set("priority", null);
  draft.set("list", "l2");

  return { draft, saved };
}

test("picks show on the task and its settings before they are saved", () => {
  const { draft } = open();
  const shown = withDraft(task, settings, draft.of("a"));

  assert.equal(shown.task.list, "l2");
  assert.equal(shown.settings.taskColours.a, "#123456");
  assert.equal(shown.settings.priorities.a, undefined);
  assert.equal(settings.priorities.a, "low");
});

test("closing without Save drops the picks", () => {
  const { draft, saved } = open();

  draft.close();
  assert.deepEqual(saved, []);
  assert.equal(draft.of("a"), null);
});

test("Save keeps them, and they stay on show until the data has them", () => {
  const { draft, saved } = open();

  draft.noteSave(true);
  draft.close();
  assert.equal(saved.length, 1);
  draft.settle(new Map([["a", task]]), settings);
  assert.ok(draft.of("a"));
  draft.settle(new Map([["a", { ...task, list: "l2" }]]), { taskColours: { a: "#123456" }, priorities: {} });
  assert.equal(draft.of("a"), null);
});

test("Save followed by another way of closing drops them", () => {
  const { draft, saved } = open();

  draft.noteSave(true);
  draft.noteSave(false);
  draft.close();
  assert.deepEqual(saved, []);
});

test("another task's editor does not hide a save still on its way", () => {
  const { draft } = open();

  draft.noteSave(true);
  draft.close();
  draft.start("b");
  assert.equal(draft.of("a").values.colour, "#123456");
  assert.equal(draft.of("b"), null);
});
