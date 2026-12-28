import { idForms } from "../shared/calendar-format.js";
import { dayKey, firstDayOf } from "../shared/dates.js";
import { summarise } from "../shared/progress.js";
import { TERMS } from "../shared/terms.js";
import { addNewLists, applyPatch, LOCAL_ONLY, normaliseSettings } from "../shared/settings.js";

let lastWrite = Promise.resolve();

function queueWrite(action) {
  const write = lastWrite.then(action);
  lastWrite = write.catch(() => {});
  return write;
}

// Two quick changes would otherwise read the same old settings and lose one of them.
function changeSettings(change) {
  return queueWrite(async () => {
    const settings = await change(await readSettings());

    await chrome.storage.local.set({ settings });
  });
}

// Calendar edits, Move and Undo can finish in any order. Read history inside the write queue.
export function writeWithOrigins(change) {
  return queueWrite(async () => {
    const { firstDays = {}, pendingOrigins = {} } = await chrome.storage.local.get(["firstDays", "pendingOrigins"]);
    await chrome.storage.local.set(change(firstDays, pendingOrigins));
  });
}

export function forgetAccountData(keys) {
  return queueWrite(() => chrome.storage.local.remove([...keys, "firstDays", "pendingOrigins"]));
}

// Keep the intermediate day even if the tab closes before Google confirms the second drag.
export function rememberOrigin({ id, from, to }) {
  return queueWrite(async () => {
    const { tasks = {}, pendingOrigins = {} } = await chrome.storage.local.get(["tasks", "pendingOrigins"]);
    const task = tasks[id];
    if (!task?.webId || task.done) return;
    if (from < to) pendingOrigins[id] = { from, to, webId: task.webId, observedAt: Date.now() };
    else delete pendingOrigins[id];
    await chrome.storage.local.set({ pendingOrigins });
  });
}

export async function readSettings() {
  const { settings } = await chrome.storage.local.get("settings");

  return normaliseSettings(settings);
}

// Stamped only for a person's own changes, so a fresh install never overwrites the copy in Drive.
export async function readStamp() {
  const { settingsSavedAt = 0 } = await chrome.storage.local.get("settingsSavedAt");

  return settingsSavedAt;
}

// Always later than the last one, so a computer whose clock is behind still wins with its newest change.
const stamp = async () => chrome.storage.local.set({ settingsSavedAt: Math.max(Date.now(), (await readStamp()) + 1) });

export async function updateSettings(patch) {
  await changeSettings((settings) => applyPatch(settings, patch));
  if (Object.keys(patch).some((field) => !LOCAL_ONLY.includes(field))) await stamp();
}

export async function replaceSettings(next, lists) {
  await changeSettings(({ language }) => addNewLists({ ...next, language }, lists));
  await stamp();
}

// Takes what another computer saved: only the fields its file holds, so an older version resets nothing.
// Skipped when something was changed here while it was being fetched.
export async function adoptSettings({ settings: remote, fields }, { savedAt, since, keepColours = false }) {
  let isSkipped = false;

  await changeSettings(async (settings) => {
    isSkipped = (await readStamp()) !== since;
    if (isSkipped) return settings;

    const taken = fields.filter((field) => !LOCAL_ONLY.includes(field)).map((field) => [field, remote[field]]);
    const next = { ...settings, ...Object.fromEntries(taken), lists: { ...settings.lists, ...remote.lists } };

    // Turning sync on must not lose colours picked on this computer.
    if (keepColours) {
      next.taskColours = { ...settings.taskColours, ...remote.taskColours };
      next.priorities = { ...settings.priorities, ...remote.priorities };
    }

    return normaliseSettings(next);
  });
  if (!isSkipped) await chrome.storage.local.set({ settingsSavedAt: savedAt });
}

export function rememberLists(lists) {
  return changeSettings((settings) => addNewLists(settings, lists));
}

export async function readCache() {
  const { lists = [], tasks = {}, sync = {} } = await chrome.storage.local.get(["lists", "tasks", "sync"]);

  return { lists, tasks, sync };
}

// Older saves hold the day alone; a date changed by hand since the move drops the note.
function sinceFor(noted, due) {
  const day = firstDayOf(noted);
  const isStillThere = !noted?.to || noted.to === due;

  return day < due && isStillThere ? day : "";
}

export async function readPageData() {
  const [{ tasks, sync }, settings, { firstDays = {} }] = await Promise.all([
    readCache(), readSettings(), chrome.storage.local.get("firstDays"),
  ]);

  return {
    settings,
    isRead: Boolean(sync.fullAt),
    // Titles stay out of the page: matching by title happens in the background.
    tasks: Object.entries(tasks).map(([id, { list, due, deadline, done, webId }]) => ({
      id, list, due, deadline, done, forms: idForms(id, webId),
      since: !done ? sinceFor(firstDays[webId], due) : "",
    })),
  };
}

export async function readOverview() {
  const [{ lists, tasks, sync }, settings, { refreshToken, isAccessRemoved, seenTerms, driveSync = {} }] = await Promise.all([
    readCache(),
    readSettings(),
    chrome.storage.local.get(["refreshToken", "isAccessRemoved", "seenTerms", "driveSync"]),
  ]);
  const open = Object.values(tasks).filter((task) => !task.done);

  return {
    settings,
    sync,
    driveSync,
    isConnected: Boolean(refreshToken),
    isAccessRemoved: Boolean(isAccessRemoved),
    // Signed-out people meet the terms at the sign-in button.
    hasNewTerms: Boolean(refreshToken) && seenTerms !== TERMS,
    lists: lists.map(({ id, title }) => ({ id, title, open: open.filter(({ list }) => list === id).length })),
    progress: summarise(Object.values(tasks), dayKey(new Date())),
  };
}

// Titles go only to the extension's own pages.
export async function readTaskViews() {
  const [{ tasks }, settings, { firstDays = {} }] = await Promise.all([
    readCache(), readSettings(), chrome.storage.local.get("firstDays"),
  ]);

  return {
    settings,
    tasks: Object.entries(tasks).map(([id, { list, title, due, deadline, done, webId, isAssigned }]) => ({
      id, list, title, due, deadline, done, webId, isAssigned,
      since: settings.showFirstDay && !done ? sinceFor(firstDays[webId], due) : "",
    })),
  };
}
