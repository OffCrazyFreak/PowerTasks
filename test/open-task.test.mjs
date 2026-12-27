import assert from "node:assert/strict";
import { test } from "node:test";
import { openTask, takeTaskToShow } from "../extension/background/open-task.js";
import { dayUrl } from "../extension/shared/calendar-format.js";

const TASK = { webId: "abc", due: "2027-01-05" };

function fakeApi({ tabs = [], isOnScreen = false } = {}) {
  const calls = [];
  const session = {};
  const api = {
    tabs: {
      query: async () => tabs,
      sendMessage: async () => isOnScreen,
      update: async (id, change) => calls.push(["update", id, change]),
      create: async (tab) => calls.push(["create", tab]),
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
  assert.equal(await takeTaskToShow({}, {}, api), "abc");
  assert.equal(await takeTaskToShow({}, {}, api), "");
});

test("a task without a date opens nothing on Calendar", async () => {
  const { api, calls } = fakeApi();

  await openTask({ id: "undated" }, api);
  assert.deepEqual(calls, []);
});
