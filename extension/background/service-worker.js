import { isColour } from "../shared/colours.js";
import { importSettings } from "../shared/settings-file.js";
import { TERMS } from "../shared/terms.js";
import { connect, disconnect, forgetIfRevoked, forgetMovesOfAnotherAccount } from "./auth.js";
import { describeClient, saveClient } from "./client.js";
import { attachCalendarTabs, sendPageData, showMoveBadge, showWarningBadge } from "./calendar-tabs.js";
import { readCache, readOverview, readPageData, readSettings, readTaskViews, rememberOrigin, replaceSettings, updateSettings } from "./store.js";
import { changeTasks, createTask, setDeadline, setPriority, undoChanges } from "./task-actions.js";
import { setUpQuickAdd } from "./quick-add.js";
import { openTask, takeTaskToShow } from "./open-task.js";
import { readLate } from "./late-count.js";
import { syncSettings } from "./drive-sync.js";
import { syncTasks } from "./sync.js";
import { matchByTitle } from "./title-match.js";
import { withRemembered } from "./chip-memory.js";
import { dismissMoveError, readMoveState } from "./move-state.js";
import { moveIfDue, moveNow, undoMove } from "./mover.js";
import { setLocale, t } from "../shared/i18n/index.js";
import { siteUrl } from "../shared/site.js";

// The refresh token must never be readable from a page script.
// Firefox has no access levels; only this extension's own scripts can reach its storage there.
chrome.storage.local.setAccessLevel?.({ accessLevel: "TRUSTED_CONTEXTS" });

async function connectGoogle() {
  const [{ lists }, { syncDrive }] = await Promise.all([readCache(), readSettings()]);

  await connect({ withDrive: syncDrive });
  await syncTasks({ isFull: true });
  await forgetMovesOfAnotherAccount(lists);
}

async function enableDriveSync() {
  // Google's screen lets the account be changed, so this counts as signing in again.
  const { lists } = await readCache();

  if (!(await connect({ withDrive: true }))) throw new Error(t("error.driveUnticked"));

  await updateSettings({ syncDrive: true });
  await syncTasks({ isFull: true });
  await forgetMovesOfAnotherAccount(lists);
  await syncSettings({ isFirst: true });
}

async function refresh() {
  await Promise.all([syncTasks(), syncSettings()]);
}

async function matchChips({ chips, language }) {
  const { tasks } = await readCache();

  try {
    return await withRemembered(chips, matchByTitle(chips, tasks, language), tasks);
  } finally {
    // Access may have been taken back while this was saving.
    await forgetIfRevoked();
  }
}

async function setTaskColour({ taskId, colour }) {
  if (colour !== null && !isColour(colour)) throw new Error(t("error.notColour"));

  await updateSettings({ taskColours: { [taskId]: colour } });
}

const calendarHandlers = {
  readPageData,
  refresh: () => syncTasks(),
  calendarEdited: () => syncTasks({ isForced: true }),
  rememberOrigin,
  matchChips,
  setTaskColour,
  setPriority,
  setDeadline,
  readLate,
  moveNow,
  takeTaskToShow,
  reportWarning: ({ hasWarning }, sender) => showWarningBadge(sender.tab.id, hasWarning),
};

const pageHandlers = {
  openTask: (message) => openTask(message),
  setTaskColour,
  readOverview,
  readTaskViews,
  changeTasks,
  undoChanges,
  createTask,
  setPriority,
  describeClient,
  saveClient: (message) => saveClient(message),
  readMoveState,
  moveNow,
  undoMove,
  connect: connectGoogle,
  disconnect,
  dismissMoveError,
  dismissTerms: () => chrome.storage.local.set({ seenTerms: TERMS }),
  refreshAll: () => syncTasks({ isFull: true }),
  refresh,
  enableDriveSync,
  updateSettings: ({ patch }) => updateSettings(patch),
  importSettings: async ({ text }) => {
    const { lists } = await readCache();

    await replaceSettings(importSettings(text), lists);
  },
};

// Messages the background writes, such as errors, use the chosen language too.
// A failed read must not leave every message waiting on a rejected promise.
// Removing the extension cannot sign out or stop the nightly script, so the page says how, in the chosen language.
const applyLanguage = () => readSettings().then(({ language }) => setLocale(language)).catch(() => {})
  .then(() => chrome.runtime.setUninstallURL(siteUrl("/uninstalled")));
let languageSet = applyLanguage();

function handlerFor(type, sender) {
  if (sender.id !== chrome.runtime.id) return undefined;

  const isOwnPage = sender.url?.startsWith(chrome.runtime.getURL(""));
  const handlers = isOwnPage ? pageHandlers : calendarHandlers;

  return Object.hasOwn(handlers, type) ? handlers[type] : undefined;
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  const handler = handlerFor(message.type, sender);

  if (!handler) return false;

  languageSet.then(() => handler(message, sender)).then(
    (data) => reply({ data }),
    (error) => reply({ error: error.message }),
  );

  return true;
});

setUpQuickAdd();

let syncTimer = 0;

// Several quick changes go to Drive together.
function syncSoon() {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(() => syncSettings(), 3000);
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.settings) languageSet = applyLanguage();
  if (changes.settings || changes.tasks || changes.firstDays) sendPageData();
  if (changes.settingsSavedAt) syncSoon();
  // A daily or shortcut move has no window of its own to report to.
  if (changes.moveError) showMoveBadge(Boolean(changes.moveError.newValue));
});

chrome.commands.onCommand.addListener(async (command) => {
  await languageSet;
  // The mover keeps its error for the toolbar menu to show.
  if (command === "move-now") return void moveNow().catch(() => {});
  const field = { "toggle-colours": "enabled", "toggle-hidden": "reveal" }[command];

  if (!field) return;

  const settings = await readSettings();

  await updateSettings({ [field]: !settings[field] });
});

const DAILY = "daily-move";
// Settings come first, as another computer may have changed how to move.
const tryDailyMove = () => languageSet.then(syncSettings).then(moveIfDue).catch(() => {});

// Checked often, so a browser opened in the afternoon still moves that day.
async function scheduleDailyMove() {
  if (!(await chrome.alarms.get(DAILY))) await chrome.alarms.create(DAILY, { delayInMinutes: 1, periodInMinutes: 30 });
}

chrome.alarms.onAlarm.addListener(({ name }) => name === DAILY && tryDailyMove());
chrome.runtime.onStartup.addListener(tryDailyMove);
// A new version may keep more about each task than the old one stored.
chrome.runtime.onInstalled.addListener(({ reason }) => {
  attachCalendarTabs(reason).catch(() => {});
  if (reason === "update") syncTasks({ isFull: true }).catch(() => {});
});
scheduleDailyMove();
// A restarted browser has no badge, while the failed move is still unread.
chrome.storage.local.get("moveError").then(({ moveError }) => moveError && showMoveBadge(true));
