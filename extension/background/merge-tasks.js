import { webIdFrom } from "../shared/calendar-format.js";
import { dayKey, firstDayOf } from "../shared/dates.js";

function pad(value) {
  return String(value).padStart(2, "0");
}

export function toRecord(task, list) {
  const { year, month, day } = task.deadline?.date ?? {};

  return {
    list,
    title: task.title ?? "",
    due: task.due?.slice(0, 10) ?? "",
    deadline: year && month && day ? `${year}-${pad(month)}-${pad(day)}` : "",
    done: task.status === "completed",
    // The day it was ticked off, where this computer is.
    ...(task.completed && { completed: dayKey(new Date(task.completed)) }),
    webId: webIdFrom(task.webViewLink),
    // Deleting it also deletes the original in Google Docs or Chat.
    ...(task.assignmentInfo && { isAssigned: true }),
  };
}

// `reads` holds one entry per list: its id, the tasks read, and whether that was the whole list.
export function mergeReads(stored, reads) {
  const listReads = new Map(reads.map((read) => [read.list, read]));
  const kept = Object.entries(stored).filter(([, task]) => listReads.get(task.list)?.isFull === false);
  const merged = Object.fromEntries(kept);

  for (const { list, items } of reads) {
    for (const { id } of items.filter((task) => task.deleted)) {
      // A moved task is reported as deleted in its old list only.
      if (merged[id]?.list === list) delete merged[id];
    }
  }
  for (const { list, items } of reads) {
    for (const task of items.filter(({ deleted }) => !deleted)) merged[task.id] = toRecord(task, list);
  }

  return merged;
}

// Compare successive reads of the same task, never the dates of two different occurrences.
export function changedOrigins(before, after, saved, moves = []) {
  const observed = new Map(moves);
  const next = { ...saved };
  let changed = false;

  for (const [id, task] of Object.entries(after)) {
    const old = before[id];
    const key = task.webId;
    // mergeReads retains the same object for rows omitted from an incremental response.
    if (old === task || !key || old?.webId !== key || old.done || task.done) continue;

    const note = saved[key];
    const origin = firstDayOf(note);
    // Two quick drags can cross the origin between reads. Require Google to confirm the final day.
    const move = observed.get(id);
    const previous = origin || old.due;
    const reset = move && move.to === task.due && move.from < previous && move.from < task.due;
    if (old.due === task.due && !reset) continue;
    const from = reset ? move.from : previous;
    if (from && task.due > from) {
      next[key] = { from, to: task.due };
      changed = true;
    } else if (note) {
      delete next[key];
      changed = true;
    }
  }

  return changed ? next : null;
}
