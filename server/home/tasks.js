import { say } from "../words.js";

// Made-up tasks only. The same ones stay on stage through every scene.
export const LISTS = { work: say("Work"), study: say("Studies"), home: say("Home"), hobby: say("Hobbies") };

export const DAYS = [[say("Mon"), 21], [say("Tue"), 22], [say("Wed"), 23], [say("Thu"), 24], [say("Fri"), 25]];

// The names and colours of extension/shared/priority.js, lowest first.
export const LEVELS = [[say("Low"), "#0969da"], [say("Medium"), "#1a7f37"], [say("High"), "#bf8700"], [say("Urgent"), "#d1242f"]];

// day and row place a task in the week: day 3 is today, row stands for its time.
export const TASKS = {
  water: { title: say("Water plants"), list: "home", day: 0, row: 1, rank: 1 },
  guitar: { title: say("Play guitar"), list: "hobby", day: 1, row: 6, rank: 0 },
  draft: { title: say("Review draft"), list: "work", day: 1, row: 2, rank: 2 },
  essay: { title: say("Submit essay"), list: "study", day: 2, row: 0, rank: 3, lateDays: 3 },
  supplier: { title: say("Call supplier"), list: "work", day: 2, row: 4, rank: 1, lateDays: 1 },
  photos: { title: say("Sort photos"), list: "hobby", day: 3, row: 5, rank: 0 },
  groceries: { title: say("Groceries"), list: "home", day: 3, row: 3, rank: 2 },
  sprint: { title: say("Plan sprint"), list: "work", day: 4, row: 1 },
  notes: { title: say("Read notes"), list: "study", day: 4, row: 4 },
  bills: { title: say("Pay the bills"), list: "home", day: 0, row: 4, isDone: true },
  room: { title: say("Book a room"), list: "study", day: 1, row: 5, isDone: true },
  campsite: { title: say("Book the campsite"), list: "home" },
};

export const UNFINISHED = ["essay", "water", "draft", "supplier", "guitar"];
export const BY_TIME = ["essay", "water", "draft", "groceries", "supplier", "photos", "guitar"];
// Equal ones go by name, as in extension/shared/task-groups.js.
export const BY_PRIORITY = ["essay", "groceries", "draft", "supplier", "water", "guitar", "photos"];
