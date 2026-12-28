import { dayKey, firstDayOf } from "../shared/dates.js";
import { forgetIfRevoked } from "./auth.js";
import { checkTime, expectTime, forgetCheck, isOutage, readTask, setDay } from "./move-checks.js";
import { forgetPreview } from "./move-state.js";
import { writeWithOrigins } from "./store.js";
import { syncTasks } from "./sync.js";
import { noteUndone } from "./undone-restarts.js";
import { paceWrite } from "./write-pace.js";
import { t } from "../shared/i18n/index.js";

// Returns what to tell the user when the task went back but lost its time.
async function undoOne(task, today) {
  const { scheduledDate, scheduledTime, deadlineDate, completed, deleted } = await readTask(task.id);

  // A task changed since the move stays as it is now.
  if (scheduledDate !== today || completed || deleted) return "";

  const expected = { id: task.id, title: task.title, time: scheduledTime };

  await expectTime(expected);

  // A deadline changed by hand since the move stays.
  const deadline = task.movedDeadline && deadlineDate === task.movedDeadline ? task.deadline : "";
  // Noted before the change, because its answer can be lost.
  if (task.isSeries) await noteUndone(task.id);

  // Google ignores a restart on an earlier day, and restoring the weekday would delete this copy, so only it goes back.
  const changed = await setDay(task.id, task.from, deadline);

  const lost = await checkTime(expected, changed).then(() => "", (error) => error.message);
  try {
    await forgetCheck(task.id);
    await writeWithOrigins((firstDays) => {
      const noted = firstDays[task.webId];
      if (firstDayOf(noted) === task.from) delete firstDays[task.webId];
      else if (noted?.to) noted.to = task.from;
      return { firstDays };
    });
  } catch (error) {
    // A lost time must stop the batch even if what follows it also failed.
    if (!lost) throw error;
  }

  return lost;
}

export async function undo() {
  const { lastMove } = await chrome.storage.local.get("lastMove");

  if (!lastMove) return;
  // Marks the day as handled first, so the daily run does not move them straight back.
  await chrome.storage.local.set({ autoDay: dayKey(new Date()) });

  const failed = [];
  let failure = "";

  for (const [index, task] of lastMove.moves.entries()) {
    await paceWrite();
    try {
      const lost = await undoOne(task, lastMove.today);

      // Stops at the first lost time, rather than repeat it on every task.
      if (lost) {
        failed.push(...lastMove.moves.slice(index + 1));
        failure = lost;
        break;
      }
    } catch (error) {
      // A restart is only worth trying again after an outage: otherwise its id may be gone for good.
      if (!task.isSeries || isOutage(error)) failed.push(task);
      failure = t("move.undoFailed", { error: error.message });
    }
  }
  await chrome.storage.local.set({
    lastMove: failed.length ? { ...lastMove, moves: failed } : null,
    moveError: failure,
  });
  await syncTasks({ isForced: true }).catch(() => {});
  await forgetPreview();
  await forgetIfRevoked();
}
