import { readPageData } from "./store.js";

const CALENDAR_TABS = { url: "https://calendar.google.com/*" };

export async function attachCalendarTabs(reason, api = chrome) {
  if (reason !== "install" && reason !== "update") return;

  const tabs = await api.tabs.query(CALENDAR_TABS);
  // A tab can close or lose site access while another one is still loading.
  await Promise.allSettled(tabs.filter((tab) => !tab.discarded).map(({ id }) =>
    api.scripting.executeScript({ target: { tabId: id }, files: ["content/loader.js"] })));
}

export async function sendPageData() {
  const tabs = await chrome.tabs.query(CALENDAR_TABS);

  if (!tabs.length) return;

  const data = await readPageData();

  // A tab can be navigating while the update is sent.
  await Promise.allSettled(tabs.map(({ id }) => chrome.tabs.sendMessage(id, { type: "pageData", data })));
}

const BADGE_COLOUR = "#f29900";

export async function showWarningBadge(tabId, hasWarning) {
  await chrome.action.setBadgeBackgroundColor({ tabId, color: BADGE_COLOUR });
  // Null lets the tab fall back to the badge of a failed move.
  await chrome.action.setBadgeText({ tabId, text: hasWarning ? "!" : null });
}

export async function showMoveBadge(hasFailed) {
  await chrome.action.setBadgeBackgroundColor({ color: BADGE_COLOUR });
  await chrome.action.setBadgeText({ text: hasFailed ? "!" : "" });
}
