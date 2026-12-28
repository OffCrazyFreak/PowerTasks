import { isColour } from "../shared/colours.js";
import { isPriority } from "../shared/priority.js";
import { getAccessToken } from "./auth.js";
import { checkTime, expectTime, forgetCheck, setDay } from "./move-checks.js";
import { forgetPreview } from "./move-state.js";
import { readCache, updateSettings } from "./store.js";
import { syncTasks } from "./sync.js";
import { deleteTask, insertTask, moveToList, patchTask } from "./tasks-api.js";
import { findToolTask } from "./tool-find.js";
import { paceWrite } from "./write-pace.js";
import { t } from "../shared/i18n/index.js";

const DAY = /^\d{4}-\d{2}-\d{2}$/;

const dueOf = (day) => (day ? `${day}T00:00:00.000Z` : null);

// Clearing a day would also drop a time added to it since.
async function checkUntimed(task) {
  if ((await findToolTask(task)).scheduledTime) throw Object.assign(new Error(t("change.hasTime")), { isKept: true });
}

// Writing a day through the public API drops the time, so a dated task goes through the tool server.
async function changeDay(task, day, onWritten) {
  if (task.due && !day) await checkUntimed(task);
  if (!task.due || !day) {
    await patchTask(task.list, task.id, { due: dueOf(day) }, await getAccessToken());

    return onWritten();
  }

  const found = await findToolTask(task);
  const expected = { id: found.id, title: task.title, time: found.scheduledTime };

  await expectTime(expected);

  const changed = await setDay(found.id, day);

  // Recorded before the check, so a lost time can still be taken back.
  onWritten();
  await forgetCheck(found.id);
  await checkTime(expected, changed);
}

// Each change records how to take it back, and what it expects to find then.
const CHANGES = {
  done: async (task, value, record) => {
    await patchTask(task.list, task.id, { status: "completed" }, await getAccessToken());
    record({ action: "reopen" });
  },
  reopen: async (task, value, record) => {
    await patchTask(task.list, task.id, { status: "needsAction" }, await getAccessToken());
    record({ action: "done" });
  },
  date: async (task, day, record) => {
    if (day && !DAY.test(day)) throw new Error(t("common.notDate"));
    await changeDay(task, day, () => record({ action: "date", value: task.due, expect: day }));
  },
  list: async (task, list, record) => {
    await moveToList(task.list, task.id, list, await getAccessToken());
    record({ action: "list", value: task.list, expect: list });
  },
  delete: async (task) => {
    await deleteTask(task.list, task.id, await getAccessToken());
  },
};

// A task changed since then stays as it is now.
function isStillThere(task, { action, expect }) {
  if (action === "date") return expect === undefined || task.due === expect;
  if (action === "list") return expect === undefined || task.list === expect;

  return task.done === (action === "reopen");
}

async function refreshViews() {
  await forgetPreview().catch(() => {});
  await syncTasks({ isForced: true }).catch(() => {});
}

let queue = Promise.resolve();

// One change at a time, so writes cannot cross or land out of order.
function inTurn(work) {
  const next = queue.then(work);

  queue = next.catch(() => {});

  return next;
}

// Signed out meanwhile, the titles of that account must not be saved again.
async function saveNote(lastChange) {
  const { refreshToken } = await chrome.storage.local.get("refreshToken");

  if (refreshToken) await chrome.storage.session.set({ lastChange });
}

async function apply(steps, isUndo) {
  const undo = [];
  const left = [];
  const batch = crypto.randomUUID();
  const failed = [];
  let changed = 0;

  // Kept by the background, as the toolbar menu closes on any click outside it.
  // An Undo keeps its record until each step is taken back.
  if (!isUndo) await chrome.storage.session.set({ lastChange: null });
  // Without a fresh read nothing can be told apart from a later change, so Undo waits.
  if (isUndo && !(await syncTasks({ isForced: true }).then(() => true, () => false))) {
    const note = { text: t("change.offline"), undo: steps, isWarning: true };

    return saveNote({ ...note, batch });
  }
  for (const [index, step] of steps.entries()) {
    const { id, action, value } = step;
    // Read each time, as a change can alter what is saved.
    const task = (await readCache()).tasks[id];

    if (!task || (isUndo && !isStillThere(task, step))) continue;
    await paceWrite();
    try {
      await CHANGES[action]({ ...task, id }, value, (back) => undo.push({ id, ...back }));
      changed += 1;
      // Saved as it goes, so a stopped worker loses no way back.
      await saveNote({ batch, text: t("change.changed", { count: changed }), undo: isUndo ? [...left, ...steps.slice(index + 1)] : undo });
    } catch (error) {
      failed.push(`${task.title}: ${error.message}`);
      // Offering it again would only fail the same way.
      if (isUndo && !error.isKept) left.push(step);
      // A lost time must not be repeated on every task.
      if (error.isLostTime) {
        const rest = steps.slice(index + 1);

        if (isUndo) left.push(...rest);
        if (rest.length) failed.push(t("change.notChanged", { count: rest.length }));
        break;
      }
    }
  }
  await refreshViews();

  const done = t(isUndo ? "change.putBack" : `change.${steps[0]?.action}`, { count: changed });
  const note = { text: failed.length ? failed.join("; ") : done, undo: isUndo ? left : undo, isWarning: failed.length > 0 };

  await saveNote({ ...note, batch });
}

export function changeTasks({ ids, action, value }) {
  if (!Object.hasOwn(CHANGES, action) || !Array.isArray(ids)) throw new Error(t("change.invalid"));

  return inTurn(() => apply(ids.map((id) => ({ id, action, value })), false));
}

// Only the batch that was shown is undone, not one another view has made since.
export function undoChanges({ batch } = {}) {
  return inTurn(async () => {
    const { lastChange } = await chrome.storage.session.get("lastChange");

    if (lastChange?.batch === batch && lastChange.undo.length) await apply(lastChange.undo, true);
  });
}

export async function setPriority({ id, priority }) {
  if (priority !== null && !isPriority(priority)) throw new Error(t("change.notPriority"));
  await updateSettings({ priorities: { [id]: priority } });
}

async function writeDeadline(list, id, day) {
  const [year, month, date] = (day || "").split("-").map(Number);
  // An empty object clears it.
  const deadline = day ? { date: { year, month, day: date } } : {};

  await paceWrite();
  await patchTask(list, id, { deadline }, await getAccessToken());
}

export async function setDeadline({ id, day }) {
  if (day && !DAY.test(day)) throw new Error(t("common.notDate"));

  return inTurn(async () => {
    const task = (await readCache()).tasks[id];

    if (!task) throw new Error(t("change.unknownTask"));

    await writeDeadline(task.list, id, day).catch((error) => {
      throw new Error(t("change.noDeadline", { error: error.message }));
    });
    await refreshViews();
  });
}

export async function createTask({ title, notes, list, day, deadline, colour, priority }) {
  if (!title?.trim()) throw new Error(t("change.needsTitle"));

  const body = { title: title.trim().slice(0, 1024), notes: (notes ?? "").slice(0, 8192), ...(DAY.test(day) && { due: dueOf(day) }) };

  await paceWrite();

  const { id } = await insertTask(list, body, await getAccessToken());
  const own = { ...(isPriority(priority) && { priorities: { [id]: priority } }), ...(isColour(colour) && { taskColours: { [id]: colour } }) };
  const unsaved = [];

  // The task exists by now, so a later failure must not invite adding it again.
  if (Object.keys(own).length) await updateSettings(own).catch(() => unsaved.push(t("change.looksSave")));
  if (DAY.test(deadline)) await writeDeadline(list, id, deadline).catch(() => unsaved.push(t("change.deadlineSave")));

  await refreshViews();

  return { warning: unsaved.join(" ") };
}
