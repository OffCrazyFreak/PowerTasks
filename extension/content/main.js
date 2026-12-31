import { CHIP, EVENT_CHIP, isFurtherAccount, MONTH_VIEW, viewedDay } from "../shared/calendar-format.js";
import { buildCss } from "../shared/chip-css.js";
import { dayKey } from "../shared/dates.js";
import { diagnosticsText } from "../shared/diagnostics.js";
import { ask } from "../shared/messages.js";
import { retry } from "../shared/retry.js";
import { indexTasks, resolveChips, taskForChip } from "../shared/task-index.js";
import { warningFor } from "../shared/warning.js";
import { watchDeadlineDrag } from "./deadline-drag.js";
import { createDetailsPopup } from "./details-popup.js";
import { withDraft } from "./task-draft.js";
import { createMoveButton } from "./move-button.js";
import { keepEventEnd } from "./keep-end.js";
import { createNameScroll } from "./name-scroll.js";
import { createNameTooltip } from "./name-tooltip.js";
import { chipText, isPaintable, isScheduleChip, namedChips, readChips } from "./page-chips.js";
import { surfaceColour } from "../ui/surface.js";
import { element } from "../ui/dom.js";
import { addPageStyles, createStyle } from "./page-styles.js";
import { markPastEvents, scheduledDay } from "./past-events.js";
import { MOVED_MARK, reflow } from "./reflow.js";
import { showTask, showTaskWhenDrawn } from "./show-task.js";
import { removeFromPage } from "./teardown.js";
import { createUnknownChips } from "./unknown-chips.js";
import { createWarningWatch } from "./warning-watch.js";
import { locale, setLocale } from "../shared/i18n/index.js";

const REFRESH_EVERY = 5 * 60 * 1000;

const listeners = new AbortController();
const { signal } = listeners;
const colours = createStyle("powertasks-colours");
const unknown = createUnknownChips({ onSettled: () => render(true) });
// Nothing slides while colours are off or the system asks for less motion.
const names = createNameScroll({
  readMode: () => (data?.settings.enabled && !matchMedia("(prefers-reduced-motion: reduce)").matches ? data.settings.scrollNames : "off"),
});
const tooltips = createNameTooltip({ isWanted: () => Boolean(chrome.runtime?.id && data?.settings.nameTooltip) });
const warnings = createWarningWatch({ readDiagnostics: () => status().diagnostics });
let data = null;
let byForm = new Map();
let byId = new Map();
let page = { chips: [], matched: new Map(), lost: [], fromTitles: 0, view: null, isSchedule: false };
let drawn = "";
let isPressed = false;

// Nothing is rearranged under a drag.
// A removed extension has put Calendar's places back, and must not move them again.
const rearrange = () => !chrome.runtime?.id || isPressed || reflow();

const refresh = () => ask("refresh").catch(() => {});

const earlierDays = new Map();

async function saveOrigin(id, move) {
  const isAlive = () => Boolean(chrome.runtime?.id && !signal.aborted && earlierDays.get(id) === move);
  let attempts = 0;
  await retry(() => {
    attempts += 1;
    return ask("rememberOrigin", { id, ...move });
  }, { isAlive });

  // Recovery can come after both reads scheduled by the original drag.
  if (attempts > 1 && isAlive()) reconcileEdit();
}

function requestEditSync() {
  ask("calendarEdited").catch(() => {});
}

let editTimer;
let followUp;

function reconcileEdit() {
  clearTimeout(editTimer);
  clearTimeout(followUp);
  editTimer = setTimeout(() => {
    if (!chrome.runtime?.id || signal.aborted) return;
    requestEditSync();
    // Calendar sometimes confirms the drag before the Tasks API can see it.
    followUp = setTimeout(() => {
      if (chrome.runtime?.id && !signal.aborted) requestEditSync();
    }, 2000);
  }, 250);
}

// The editor is gone by the time Google can refuse, so the reason shows beside the page.
function showError(message) {
  const toast = element("div", { class: "powertasks-toast", role: "alert" }, element("p", { text: message }));

  document.body.append(toast);
  setTimeout(() => toast.remove(), 8000);
}

// A moved task is found in its new list only once Google's save has been read.
async function saveDeadline(id, day, isMoved) {
  if (isMoved) {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    await ask("calendarEdited");
  }
  await ask("setDeadline", { id, day });
}

let deadlineSaves = Promise.resolve();

// Rejects after saying why, so a drag knows to put the entry back.
function queueDeadline(id, day, isMoved) {
  const saved = deadlineSaves.then(() => saveDeadline(id, day, isMoved));

  deadlineSaves = saved.catch((error) => showError(error.message));

  return saved;
}

// The list is left to Google, which has just saved it.
function saveDraft(id, { colour, priority, deadline, list }) {
  if (colour !== undefined) ask("setTaskColour", { taskId: id, colour }).catch(() => {});
  if (priority !== undefined) ask("setPriority", { id, priority }).catch(() => {});
  // One after another, so a date saved later is never overtaken by one still waiting.
  if (deadline !== undefined) queueDeadline(id, deadline, list !== undefined).catch(() => {});
}

let isDrawQueued = false;

const popup = createDetailsPopup({
  signal,
  save: saveDraft,
  // Picked during a draw, so drawn once that one is done.
  onPreview: () => {
    if (isDrawQueued) return;
    isDrawQueued = true;
    queueMicrotask(() => {
      isDrawQueued = false;
      render(true);
    });
  },
  onClose: reconcileEdit,
});

const moveButton = createMoveButton({
  // A second account beside the first may not be the connected one.
  countLate: () => (data?.settings.enabled && data.settings.moveButton && !isFurtherAccount(location.pathname) ? ask("readLate") : Promise.resolve(0)),
  move: () => ask("moveNow"),
});

function render(isForced = false) {
  if (!data || signal.aborted) return;

  // Events come and go without changing the tasks on the page, so this runs on every change.
  markPastEvents(data.settings);
  moveButton.draw();

  const chips = readChips();
  const { pathname } = location;
  const surface = surfaceColour();
  const labels = chips.map(chipText);
  const days = chips.map(chip => chip.kind === "deadline" ? "" : scheduledDay(chip.element));
  const signature = JSON.stringify([locale(), pathname, dayKey(new Date()), surface, chips.map(({ key }) => key), labels, days, popup.draft.all]);
  unknown.invalidate(chips, labels);

  popup.update({ settings: data.settings, findTask: (key, id) => {
    if (id) return byId.get(id);

    const found = unknown.byTitle.get(key);
    const own = taskForChip(key, byForm);
    const task = own ?? byId.get(found?.id);

    // A borrowed copy stands for another day, so nothing of its own may be written through it.
    return task && !own && found.isCopy ? { ...task, isCopy: true } : task;
  } });
  // Calendar can redraw a task without changing what is on the page.
  names.update(namedChips(chips, page.matched));
  if (!isForced && signature === drawn) return rearrange();
  drawn = signature;

  const resolved = resolveChips(chips, { byForm, byId, byTitle: unknown.byTitle });
  // Tasks of another account must not be coloured by a title they happen to share.
  const isOtherAccount = isFurtherAccount(pathname) && resolved.matched.size === resolved.fromTitles;
  const { matched, unmatched, fromTitles } = isOtherAccount ? { ...resolved, matched: new Map(), fromTitles: 0 } : resolved;
  if (!isPressed && !isOtherAccount) {
    for (const [index, chip] of chips.entries()) {
      const task = matched.get(chip.key);
      if (!task || task.isCopy || chip.kind === "deadline" || !task.due) continue;
      const due = days[index];
      if (!due) continue;
      const original = task.since || task.due;
      const first = earlierDays.get(task.id)?.from || original;
      if (due < first || first < original) {
        const move = { from: due < first ? due : first, to: due };
        if (earlierDays.get(task.id)?.to !== due) {
          earlierDays.set(task.id, move);
          saveOrigin(task.id, move);
        }
      }
      if (due === task.due && first === original) continue;
      const since = !task.done && first < due ? first : "";
      matched.set(chip.key, { ...task, due, since });
    }
  }
  const today = dayKey(new Date());
  const view = viewedDay(pathname, today);
  const isSchedule = chips.some(isScheduleChip);
  // What is picked in the editor shows on the page before it is saved.
  let { settings } = data;
  const drawnTasks = new Map(matched);

  for (const [key, task] of matched) {
    const next = withDraft(task, settings, popup.draft.of(task.id));

    if (next.task === task) continue;
    drawnTasks.set(key, next.task);
    settings = next.settings;
  }
  const css = buildCss({ matched: drawnTasks, settings, today, surface, isSchedule });
  const lost = isOtherAccount ? [] : unknown.lostAmong(unmatched);

  if (colours.textContent !== css) colours.textContent = css;
  // After the styles, which decide what is hidden.
  rearrange();
  names.update(namedChips(chips, matched));
  page = { chips, matched, lost, fromTitles, view, isSchedule };
  if (data.isRead) unknown.add(unmatched);
  const found = chips.filter(({ key }) => matched.has(key));
  const isUnpainted = found.length > 0 && !found.some(isPaintable);

  // Calendar may still be drawing, so an unpainted page is looked at again on its next change.
  if (isUnpainted) drawn = "";
  const warning = warningFor({ ...data, lost: lost.length, isUnpainted, chipCount: chips.length, view: document.querySelector(MONTH_VIEW) ? null : view, today });

  warnings.update(data.settings.showWarnings ? warning : null);
}

function status() {
  return {
    coloured: data?.settings.enabled ? page.matched.size : 0,
    warning: warnings.current,
    diagnostics: diagnosticsText({
      ...page,
      matched: page.matched.size,
      version: chrome.runtime.getManifest().version,
      browser: navigator.userAgent,
      language: document.documentElement.lang,
      tasks: data?.tasks.length ?? 0,
      warning: warnings.current,
    }),
  };
}

function use(next) {
  data = next;
  setLocale(next.settings.language);
  byForm = indexTasks(next.tasks);
  byId = new Map(next.tasks.map((task) => [task.id, task]));
  for (const [id, move] of earlierDays) {
    const task = byId.get(id);
    const confirmed = task?.due === move.to && (task.since || task.due) === move.from;
    if (!task?.due || task.done || confirmed) earlierDays.delete(id);
  }
  tooltips.update();
  popup.draft.settle(byId, next.settings);
  render(true);
  moveButton.update();
  unknown.rematch();
}

chrome.runtime.onMessage.addListener((message, sender, reply) => {
  if (sender.id !== chrome.runtime.id) return;
  if (message.type === "pageData") use(message.data);
  if (message.type === "readStatus") reply(status());
  if (message.type === "showTask") reply(showTask(message.task));
});

async function start() {
  addPageStyles();
  watchDeadlineDrag({ signal, findTask: (key) => taskForChip(key, byForm), save: queueDeadline });
  keepEventEnd({ signal, isWanted: () => Boolean(chrome.runtime?.id && data?.settings.keepEventEnd) });

  let frame = 0;
  let observer;
  let refreshing;
  let ticking;

  function stopIfDetached() {
    if (chrome.runtime?.id || signal.aborted) return;

    listeners.abort();
    clearTimeout(editTimer);
    clearTimeout(followUp);
    clearInterval(watching);
    clearInterval(refreshing);
    clearInterval(ticking);
    observer?.disconnect();
    warnings.stop();
    names.stop();
    tooltips.stop();
    if (colours.isConnected) removeFromPage();
  }

  const watching = setInterval(stopIfDetached, 2000);
  document.addEventListener("powertasks-attach", stopIfDetached, { signal });

  const first = await retry(() => ask("readPageData"), { isAlive: () => Boolean(chrome.runtime?.id) });

  if (!first || signal.aborted || !chrome.runtime?.id) return;
  // A push that arrived while retrying is newer than nothing, so it stays.
  if (!data) use(first);
  ask("takeTaskToShow").then((task) => task && showTaskWhenDrawn(task, signal)).catch(() => {});

  observer = new MutationObserver((records) => {
    if (records.every(record => record.attributeName === "style" && !record.target.matches(EVENT_CHIP))) return;
    frame ||= requestAnimationFrame(() => {
      frame = 0;
      render();
    });
  });

  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
    attributeFilter: ["data-eventid", "data-datekey", "aria-checked", "aria-label", "style"],
  });
  let pressedChip;
  let nativeDrag = false;
  document.addEventListener("dragstart", (event) => {
    nativeDrag = Boolean(pressedChip || event.target.closest(CHIP));
  }, { capture: true, signal });
  function afterInteraction() {
    if (!chrome.runtime?.id || signal.aborted) return;
    requestAnimationFrame(() => render(true));
    reconcileEdit();
  }

  document.addEventListener("change", (event) => {
    if (event.target.closest('[role="dialog"],[role="complementary"]')) afterInteraction();
  }, { capture: true, signal });
  document.addEventListener("keyup", (event) => {
    if (["Enter", "Delete", " "].includes(event.key) && event.target.closest('[role="dialog"],[role="checkbox"],[data-eventid],[role="complementary"]')) afterInteraction();
  }, { capture: true, signal });
  document.addEventListener("click", (event) => {
    if (event.target.closest('[role="checkbox"],[role="dialog"] button,[role="dialog"] [role="button"]')) afterInteraction();
  }, { capture: true, signal });
  for (const [name, isDown] of [["pointerdown", true], ["pointerup", false], ["pointercancel", false], ["dragend", false]]) {
    document.addEventListener(name, (event) => {
      if (isDown) {
        const chip = event.target.closest(CHIP);
        pressedChip = chip && { x: event.clientX, y: event.clientY };
      } else if (name === "dragend" && nativeDrag) {
        nativeDrag = false;
        pressedChip = null;
        afterInteraction();
      } else if (pressedChip) {
        const dragged = Math.hypot(event.clientX - pressedChip.x, event.clientY - pressedChip.y) > 3;
        pressedChip = null;
        if (dragged && name !== "pointercancel") afterInteraction();
      }
      isPressed = isDown;
      if (!isDown) rearrange();
    }, { capture: true, signal });
  }
  // A widened entry has more room for its name once it has finished moving.
  document.addEventListener("transitionend", (event) => event.target.hasAttribute?.(MOVED_MARK) && render(), { signal });
  render(true);
  refresh();
  refreshing = setInterval(() => document.visibilityState === "visible" && refresh(), REFRESH_EVERY);
  // An event ends without the page changing.
  let countedDay = dayKey(new Date());
  ticking = setInterval(() => {
    if (!data || signal.aborted) return;
    // A new day makes new tasks late without anything else changing.
    if (countedDay !== dayKey(new Date())) moveButton.update();
    countedDay = dayKey(new Date());
    markPastEvents(data.settings);
    rearrange();
  }, 60 * 1000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || !chrome.runtime?.id) return;

    render(true);
    refresh();
  }, { signal });
}

start();
