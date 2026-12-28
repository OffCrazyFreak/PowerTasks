// What a task form offers, declared once for the New task window and Calendar's editor.
// Google's editor has these itself; the New task window draws them.
export const GOOGLE_FIELDS = ["title", "notes", "list", "date"];

// PowerTasks' own, each with the setting that switches it off.
export const OWN_FIELDS = { priority: "taskFields", deadline: "taskFields", colour: "singleTaskColours" };
