import { COLOUR_MENU_CSS } from "../ui/colour-menu.js";
import { dayKey } from "../shared/dates.js";
import { todayGroups } from "../shared/task-groups.js";
import { ask } from "../shared/messages.js";
import { redraw, switchControl } from "../ui/controls.js";
import { surfaceColour } from "../ui/surface.js";
import { termsLine } from "../ui/terms-line.js";
import { element } from "../ui/dom.js";
import { createActions } from "./actions.js";
import { readCalendarStatus } from "./calendar-status.js";
import { latestOnly } from "./latest.js";
import { createMoveNotes } from "./move-notes.js";
import { listsView } from "./views/lists.js";
import { panelButton } from "./views/panel-button.js";
import { createSelectView } from "./views/select.js";
import { searchView, todayView } from "./views/today.js";
import { applyPage } from "../shared/i18n/apply-page.js";
import { setLocale, t, tNodes } from "../shared/i18n/index.js";
import { siteUrl } from "../shared/site.js";

const TABS = ["today", "lists", "select"];
const isPanel = new URLSearchParams(location.search).has("panel");
const root = document.getElementById("popup");
let error = "";
// Chosen in settings until a tab is pressed.
let tab = "";
let query = "";

const actions = createActions({ draw, showError: (message) => { error = message; } });
const moveNotes = createMoveNotes({ draw, actions });
const select = createSelectView({ draw });

function note(text, label, onclick, kind = "") {
  return element("div", { class: `note ${kind}`, role: "status" }, element("p", { text }),
    label && element("button", { type: "button", class: "text", text: label, onclick }));
}

function termsNote() {
  const terms = element("a", { href: siteUrl("/terms-of-use"), target: "_blank", rel: "noreferrer", text: t("popup.termsLink") });

  return element("div", { class: "note", role: "status" }, element("p", {}, ...tNodes("popup.newTerms", { terms })),
    element("button", { type: "button", class: "text", "data-focus": "terms", text: t("popup.ok"), onclick: () => actions.run("dismissTerms") }));
}

function warningNote(page) {
  const copy = async (event) => {
    await navigator.clipboard.writeText(page.diagnostics);
    event.target.textContent = t("common.copied");
  };

  return note(page.warning.message, t("common.copyDiagnostics"), copy, "warning");
}

// A passing look at what the settings hide, the same as the keyboard shortcut.
function peek({ hideDone, hidePast, reveal, lists }) {
  if (!reveal && !hideDone && !hidePast && !Object.values(lists).some(({ shown }) => shown === false)) return null;

  return element("p", { class: "peek" }, element("button", {
    type: "button", class: "text", "data-focus": "reveal", text: reveal ? t("popup.revealOff") : t("popup.revealOn"),
    onclick: () => actions.change({ reveal: !reveal }),
  }));
}

function footer(page, isOn) {
  const count = page?.coloured ?? 0;
  const coloured = t("popup.coloured", { count });
  const text = !isOn ? t("popup.coloursOff") : !page ? t("popup.openCalendar") : coloured;

  return element("footer", {},
    element("span", { class: "dim" }, element("u", { class: isOn && count ? "" : "idle" }), text),
    element("button", { type: "button", class: "text", text: t("popup.settings"), onclick: () => chrome.runtime.openOptionsPage() }));
}

// Firefox lets people take a site permission away, and nothing works without this one.
const CALENDAR = { origins: ["https://calendar.google.com/*"] };

function progressLine({ today, week }, { dailyGoal }) {
  const goal = dailyGoal ? t("popup.goalToday", { today, goal: dailyGoal }) : t("popup.doneToday", { today });
  const line = t("popup.week", { today: goal, week });
  const text = dailyGoal && today >= dailyGoal ? t("popup.goalReached", { line }) : line;

  return element("p", { class: "progress dim", text });
}

function searchBox() {
  return element("input", {
    type: "search", class: "search", "data-focus": "search", placeholder: t("popup.search"), "aria-label": t("popup.search"),
    value: query,
    oninput: (event) => {
      query = event.target.value;
      draw();
    },
  });
}

function tabs(current) {
  return element("nav", {}, ...TABS.map((name) => element("button", {
    type: "button", "data-focus": `tab-${name}`, "aria-current": String(current === name), text: t(`popup.tab.${name}`),
    onclick: () => {
      tab = name;
      root.querySelector(".view")?.scrollTo(0, 0);
      draw();
    },
  })));
}

async function addTask() {
  await chrome.windows.create({ url: chrome.runtime.getURL("pages/add.html"), type: "popup", width: 400, height: 600 });
}

function body(overview, views) {
  const data = { ...views, actions, surface: surfaceColour(), lists: overview.lists, today: dayKey(new Date()) };

  const current = tab || overview.settings.startTab;

  if (current === "select") return [select.render(data, query)];
  if (query.trim()) return [searchView(data, query)];
  if (current === "today") return [todayView(data, { onMoveAll: moveNotes.isAllListed(lateListed(views)) && (() => actions.run("moveNow").then(moveNotes.load)), onAdd: addTask })];

  return [listsView(overview.lists, overview.settings, actions),
    !overview.lists.length && !overview.sync.error && element("p", { class: "empty dim", text: t("popup.noLists") }),
    overview.settings.showProgress && progressLine(overview.progress, overview.settings)];
}

function lateListed({ tasks, settings }) {
  const late = (tab || settings.startTab) === "today" && !query.trim() ? todayGroups(tasks, settings, dayKey(new Date())).late : [];

  return new Set(late.map(({ webId }) => webId).filter(Boolean));
}

function show([overview, views, page, isAllowed]) {
  const { settings, sync, isConnected, isAccessRemoved, hasNewTerms } = overview;
  const problem = error || sync.error;

  setLocale(settings.language);
  applyPage(document);

  redraw(root,
    element("header", {}, element("h1", { text: "PowerTasks" }),
      element("div", {}, !isPanel && settings.panelButton && panelButton(),
        switchControl({ id: "enabled", label: t("popup.colours"), isOn: settings.enabled, onChange: (enabled) => actions.change({ enabled }) }))),
    hasNewTerms && termsNote(),
    isConnected && searchBox(),
    isConnected && tabs(tab || settings.startTab),
    isConnected && element("div", { class: "view" }, ...body(overview, views)),
    peek(settings),
    !isAllowed && note(t("popup.allowText"), t("popup.allow"), async () => {
      await chrome.permissions.request(CALENDAR);
      draw();
    }, "warning"),
    !isConnected && note(isAccessRemoved ? t("common.accessRemoved") : t("popup.connectText"), t("common.connect"), () => actions.run("connect")),
    !isConnected && termsLine(),
    isConnected && problem && note(problem, t("common.tryAgain"), () => actions.run("refreshAll"), "warning"),
    !isConnected && error && note(error, "", null, "warning"),
    // The Today tab lists late tasks itself, so only Undo and what stayed are added there.
    ...(isConnected ? moveNotes.render({ listed: lateListed(views) }) : []),
    page?.warning && warningNote(page),
    footer(page, settings.enabled));
}

function read() {
  return Promise.all([ask("readOverview"), ask("readTaskViews"), readCalendarStatus({ active: true, currentWindow: true }),
    chrome.permissions.contains(CALENDAR)]);
}

// A function declaration, because createActions takes it before this line runs.
function draw() {
  return redrawLatest();
}

const redrawLatest = latestOnly(read, show);

document.head.append(element("style", { text: COLOUR_MENU_CSS }));
document.documentElement.classList.toggle("panel", isPanel);
draw();
moveNotes.load();
// A change to several tasks alters what is left to move.
chrome.storage.session.onChanged?.addListener((changes) => "lastChange" in changes && moveNotes.load());
// Tasks ticked off elsewhere since the last read should count too.
ask("refresh").catch(() => {});
