import { dayUrl, isFurtherAccount, viewedDay } from "../shared/calendar-format.js";
import { dayKey } from "../shared/dates.js";
import { readCache } from "./store.js";

const CALENDAR_TABS = { url: "https://calendar.google.com/*" };
// A page that takes longer than this to load must not open a task out of nowhere.
const WAIT_MS = 30000;
// A tab the browser has put to sleep does not answer until it is opened.
const ANSWER_MS = 1000;

async function calendarTab(api) {
  const found = await api.tabs.query(CALENDAR_TABS);
  // A second Google account opened beside the first does not hold these tasks.
  const main = found.filter(({ url }) => !url || !isFurtherAccount(new URL(url).pathname));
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

// Opens a task's own box on Calendar: in place when its day is on screen, otherwise on its day view.
export async function openTask({ id }, api = chrome) {
  const { tasks } = await readCache();
  const task = tasks[id];

  if (!task?.webId || !task.due) return;

  const tab = await calendarTab(api);
  const wanted = { id, webId: task.webId };

  if (tab && await isOnScreen(api, tab, wanted)) return show(api, tab);

  // Kept for the page to ask for once it has loaded.
  await api.storage.session.set({ taskToShow: { task: wanted, at: Date.now() } });

  const url = dayUrl(task.due, tab?.url);

  if (!tab || !canLeave(tab)) return api.tabs.create({ url });
  await api.tabs.update(tab.id, { url });
  await show(api, tab);
}

export async function takeTaskToShow(message, sender, api = chrome) {
  const { taskToShow } = await api.storage.session.get("taskToShow");

  if (!taskToShow) return null;
  await api.storage.session.remove("taskToShow");

  return Date.now() - taskToShow.at < WAIT_MS ? taskToShow.task : null;
}
