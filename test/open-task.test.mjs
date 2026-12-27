import assert from "node:assert/strict";
import { test } from "node:test";
import { openTask, takeTaskToShow } from "../extension/background/open-task.js";
import { dayUrl, isChipOf } from "../extension/shared/calendar-format.js";

const TASK = { webId: "abc", due: "2027-01-05" };

function fakeApi({ tabs = [], isOnScreen = false } = {}) {
  const calls = [];
  const session = {};
  const api = {
    tabs: {
      query: async () => tabs,
      sendMessage: async () => isOnScreen,
      update: async (id, change) => calls.push(["update", id, change]),
      create: async (tab) => {
        calls.push(["create", tab]);

        return { id: 22 };
      },
    },
    windows: { getLastFocused: async () => ({ id: 1 }), update: async () => {} },
    storage: { session: { get: async () => session, set: async (values) => Object.assign(session, values), remove: async (key) => delete session[key] } },
  };

  globalThis.chrome = { storage: { local: { get: async () => ({ tasks: { t: TASK, undated: { webId: "x", due: "" } } }) } } };

  return { api, calls, session };
}

test("the day view keeps the Google account of the open tab", () => {
  assert.equal(dayUrl("2027-01-05"), "https://calendar.google.com/calendar/r/day/2027/1/5");
  assert.equal(dayUrl("2027-01-05", "https://calendar.google.com/calendar/u/1/r/week"), "https://calendar.google.com/calendar/u/1/r/day/2027/1/5");
});

test("a task already on screen is opened without leaving the view", async () => {
  const { api, calls, session } = fakeApi({ tabs: [{ id: 7, windowId: 1 }], isOnScreen: true });

  await openTask({ id: "t" }, api);
  assert.deepEqual(calls, [["update", 7, { active: true }]]);
  assert.equal(session.taskToShow, undefined);
});

test("otherwise the task's day is opened and the page asks which task once", async () => {
  const { api, calls } = fakeApi();

  await openTask({ id: "t" }, api);
  assert.deepEqual(calls, [["create", { url: dayUrl(TASK.due) }]]);
  assert.equal(await takeTaskToShow({}, { tab: { id: 99 } }, api), null);
  assert.deepEqual(await takeTaskToShow({}, { tab: { id: 22 } }, api), { id: "t", webId: "abc" });
  assert.equal(await takeTaskToShow({}, { tab: { id: 22 } }, api), null);
});

test("a task without a date opens nothing on Calendar", async () => {
  const { api, calls } = fakeApi();

  await openTask({ id: "undated" }, api);
  assert.deepEqual(calls, []);
});

test("a tab in the event editor is left alone and the day opens beside it", async () => {
  const { api, calls } = fakeApi({ tabs: [{ id: 7, windowId: 1, url: "https://calendar.google.com/calendar/u/0/r/eventedit" }] });

  await openTask({ id: "t" }, api);
  assert.deepEqual(calls, [["create", { url: dayUrl(TASK.due, "https://calendar.google.com/calendar/u/0/r/eventedit") }]]);
});

test("a second account's tab is not navigated; the day opens beside it", async () => {
  const { api, calls } = fakeApi({ tabs: [{ id: 7, windowId: 1, url: "https://calendar.google.com/calendar/u/1/r/week" }] });

  assert.equal(await openTask({ id: "t" }, api), true);
  assert.deepEqual(calls, [["create", { url: dayUrl(TASK.due) }]]);
});

test("a chip is matched in the forms Calendar writes ids, never a deadline", () => {
  const task = { id: "YWJj", webId: "web1" };

  for (const key of ["tasks_web1", "ttb_web1", "tasks_YWJj", `tasks_${btoa("web1 owner@example.com")}`]) assert.ok(isChipOf(key, task), key);
  for (const key of ["tasks_/dl_web1", "tasks_other", "bday_web1"]) assert.ok(!isChipOf(key, task), key);
});
