import { dayUrl, isFurtherAccount, viewedDay } from "../shared/calendar-format.js";
import { dayKey } from "../shared/dates.js";
import { readCache } from "./store.js";

const CALENDAR_TABS = { url: "https://calendar.google.com/*" };
// A page that takes longer than this to load must not open a task out of nowhere.
const WAIT_MS = 30000;
// A tab the browser has put to sleep does not answer until it is opened.
const ANSWER_MS = 1000;

// A second Google account opened beside the first may not hold these tasks.
const isMainAccount = ({ url }) => !url || !isFurtherAccount(new URL(url).pathname);

async function calendarTab(api) {
  const found = await api.tabs.query(CALENDAR_TABS);
  const main = found.filter(isMainAccount);
  const tabs = main.length ? main : found;
  const { id: windowId } = await api.windows.getLastFocused();

  return tabs.find((tab) => tab.active && tab.windowId === windowId)
    ?? tabs.find((tab) => tab.windowId === windowId) ?? tabs[0];
}

// Leaving the event editor or the settings would lose what is typed there.
const canLeave = ({ url }) => !url || viewedDay(new URL(url).pathname, dayKey(new Date())) !== null;

function isOnScreen(api, tab, task) {
  const answer = api.tabs.sendMessage(tab.id, { type: "showTask", task }).catch(() => false);

  return Promise.race([answer, new Promise((resolve) => setTimeout(resolve, ANSWER_MS, false))]);
}

async function show(api, tab) {
  await api.tabs.update(tab.id, { active: true });
  await api.windows.update(tab.windowId, { focused: true });
}

// Kept for that tab alone to ask for once it has loaded.
const keepFor = (api, tab, task) => api.storage.session.set({ taskToShow: { task, tabId: tab.id, at: Date.now() } });

// Opens a task's own box on Calendar: in place when its day is on screen, otherwise on its day view.
export async function openTask({ id }, api = chrome) {
  const { tasks } = await readCache();
  const task = tasks[id];

  if (!task?.webId || !task.due) return false;

  const tab = await calendarTab(api);
  const wanted = { id, webId: task.webId };

  if (tab && await isOnScreen(api, tab, wanted)) {
    await show(api, tab);

    return true;
  }
  // Another account's tab is never navigated away from its view.
  if (!tab || !isMainAccount(tab) || !canLeave(tab)) {
    const created = await api.tabs.create({ url: dayUrl(task.due, tab && isMainAccount(tab) ? tab.url : undefined) });

    await keepFor(api, created, wanted);

    return true;
  }
  await keepFor(api, tab, wanted);
  await api.tabs.update(tab.id, { url: dayUrl(task.due, tab.url) });
  await show(api, tab);

  return true;
}

export async function takeTaskToShow(message, sender, api = chrome) {
  const { taskToShow } = await api.storage.session.get("taskToShow");

  if (!taskToShow || taskToShow.tabId !== sender.tab?.id) return null;
  await api.storage.session.remove("taskToShow");

  return Date.now() - taskToShow.at < WAIT_MS ? taskToShow.task : null;
}
