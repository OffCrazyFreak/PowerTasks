import { editorControls, CHIP_KEY_ATTRIBUTE, DETAILS_MARK, listRow, parseChipKey, titleSquare, EVENT_CHIP, QUESTION_FIELD } from "../shared/calendar-format.js";
import { colourFor } from "../shared/settings.js";
import { OWN_FIELDS } from "../shared/task-fields.js";
import { element } from "../ui/dom.js";
import { deadlineLine, EDITOR_FIELDS, priorityLine } from "./task-fields.js";
import { createDraft, withDraft } from "./task-draft.js";
import { locale, t } from "../shared/i18n/index.js";

const ROW = "powertasks-row";
const COPY_MARK = "data-powertasks-copy";
const COLOUR = "powertasks-colour";
const SQUARE = "data-powertasks-square";
const EDIT_MARK = "data-powertasks-editor";
const CLICK_AGE = 5000;

const isQuestion = (dialog) => Boolean(dialog.querySelector(QUESTION_FIELD));

function isVisible(node) {
  return node.getClientRects().length > 0 && getComputedStyle(node).visibility !== "hidden";
}

function onlyButtons(node) {
  if (node.matches('button,[role="button"]')) return true;
  return node.childElementCount > 0 && [...node.children].every(onlyButtons);
}

// The dialog is an invisible frame; the row goes inside its card, above the button bar.
function insertIntoCard(dialog, row, save) {
  if (save) {
    let bar = save;
    // Keep wrappers around the button intact, including a sibling Cancel button.
    while (bar.parentElement !== dialog) {
      const siblings = [...bar.parentElement.children].filter((node) => node !== row && node !== bar && node.offsetHeight);
      if (siblings.some((node) => !onlyButtons(node))) break;
      bar = bar.parentElement;
    }
    if (bar.previousElementSibling !== row) bar.before(row);
    return;
  }
  if (row.isConnected) return;

  const shown = (node) => [...node.children].filter((child) => child.offsetWidth > 0);
  let column = dialog;
  let parts = shown(column);

  while (parts.length === 1) {
    column = parts[0];
    parts = shown(column);
  }

  // Not laid out yet: a later change to the page tries again.
  if (!parts.length) return;
  column.insertBefore(row, parts.at(-1));
}

// Calendar reuses popup nodes, so a mark must not outlive the task it was made for.
function forget(dialog) {
  dialog.removeAttribute(DETAILS_MARK);
  dialog.removeAttribute(COPY_MARK);
  dialog.removeAttribute(EDIT_MARK);
  dialog.querySelector(`.${ROW}`)?.remove();
  dialog.querySelector(`.${COLOUR}`)?.remove();
  dialog.querySelector(`[${SQUARE}]`)?.removeAttribute(SQUARE);
}

function forgetAll() {
  document.querySelectorAll(`[${DETAILS_MARK}]:not([${EDIT_MARK}])`).forEach(forget);
}

// Calendar hides its own deadline on repeating tasks, so once it has been seen ours is never offered.
const googleDeadline = () => `powertasks-google-deadline ${location.pathname.match(/\/u\/\d+\//)?.[0] ?? ""}`;

// The details card only shows what is set; the editor is where it is changed.
function cardLines(task, settings) {
  if (!settings.taskFields || task.isCopy) return [];

  const priority = settings.priorities[task.id];

  return [priority && priorityLine(priority), task.deadline && !localStorage.getItem(googleDeadline()) && deadlineLine(task.deadline)];
}

function editorLines(task, settings, { onPick, hasDeadline }) {
  if (task.isCopy) return [];

  const offersDeadline = !hasDeadline && !localStorage.getItem(googleDeadline());

  return [settings[OWN_FIELDS.priority] && EDITOR_FIELDS.priority(settings.priorities[task.id], (value) => onPick("priority", value)),
    settings[OWN_FIELDS.deadline] && offersDeadline && EDITOR_FIELDS.deadline(task.deadline, (value) => onPick("deadline", value))];
}

// The colour sits beside Google's list dropdown, or on its own row where there is none.
function placeColour(dialog, found, row, task, settings, onPick) {
  const old = dialog.querySelector(`.${COLOUR}`);
  const signature = [locale(), task.id, colourFor(task, settings)].join(" ");
  const host = found?.column ?? row.querySelector(".powertasks-own-colour");

  if (!settings[OWN_FIELDS.colour] || !host) return old?.remove();
  if (old?.dataset.task === signature && old.parentElement === host) return;

  const button = EDITOR_FIELDS.colour(colourFor(task, settings), (value) => onPick("colour", value));

  button.classList.add(COLOUR);
  button.dataset.task = signature;
  old?.remove();
  found?.column.classList.add("powertasks-beside");
  host.append(button);
}

export function createDetailsPopup({ signal, save: saveDraft, onPreview, onClose }) {
  let clicked = null;
  let openCount = 0;
  let saveButton = null;
  const draft = createDraft({ save: saveDraft, onChange: onPreview });
  function noteClick(event) {
    const target = event.target.closest?.(`[${CHIP_KEY_ATTRIBUTE}]`);

    if (target?.closest(EVENT_CHIP)) {
      const key = target.getAttribute(CHIP_KEY_ATTRIBUTE);

      clicked = { key, at: Date.now() };
      forgetAll();
    } else if (!event.target.closest?.('[role="dialog"],[role="alertdialog"]')) {
      // Some other dialog, such as "Create", must not inherit the last task.
      clicked = null;
      forgetAll();
    }
  }

  function keyFor(dialog) {
    const own = [...dialog.querySelectorAll(`[${CHIP_KEY_ATTRIBUTE}]`)]
      .map((node) => node.getAttribute(CHIP_KEY_ATTRIBUTE))
      .find(parseChipKey);

    return own ?? (clicked && Date.now() - clicked.at < CLICK_AGE ? clicked.key : null);
  }

  // Google's Save keeps the picks; closing any other way drops them.
  function noteSave(event) {
    if (saveButton?.contains(event.target)) draft.noteSave(true);
    // Going back to the editor or answering its discard question undoes it; the repeat question does not.
    else if (event.target.closest?.(`[role="alertdialog"] button,[${EDIT_MARK}] button`) && !event.target.closest(`.${ROW},.${COLOUR}`)) draft.noteSave(false);
  }

  document.addEventListener("click", noteClick, { capture: true, signal });
  document.addEventListener("click", noteSave, { capture: true, signal });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") draft.noteSave(false);
    // Enter in the title field saves as the button does.
    if (event.key === "Enter" && !event.isComposing && event.target === event.target.closest?.(`[${EDIT_MARK}]`)?.querySelector('input[type="text"]')) draft.noteSave(true);
  }, { capture: true, signal });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") noteClick(event);
  }, { capture: true, signal });

  function update({ settings, findTask }) {
    // A dialog that lists chips is "+N more", not the details of one task.
    const dialogs = [...document.querySelectorAll('[role="dialog"]')].filter((dialog) => !dialog.querySelector(EVENT_CHIP));
    const listIds = Object.keys(settings.lists);
    let count = 0;
    let isEditing = false;

    for (const dialog of dialogs) {
      if (!isVisible(dialog) || isQuestion(dialog)) {
        forget(dialog);
        continue;
      }

      const key = keyFor(dialog);
      const byKey = findTask(key);
      const marked = byKey ?? findTask(null, dialog.getAttribute(DETAILS_MARK));
      // Once the click is forgotten, the box itself remembers that it shows a copy.
      const stored = marked && !byKey && dialog.hasAttribute(COPY_MARK) ? { ...marked, isCopy: true } : marked;

      if (!stored || !settings.enabled) {
        forget(dialog);
        continue;
      }

      const { save, hasDeadline } = editorControls(dialog);
      // Google hides Save behind its "Discard changes?" question, with the editor and its fields still there.
      const isEditor = Boolean(save) || (dialog.hasAttribute(EDIT_MARK) && Boolean(dialog.querySelector('[role="combobox"]')));
      const found = isEditor ? listRow(dialog, listIds) : null;

      if (isEditor) {
        const values = draft.start(stored.id);

        isEditing = true;
        dialog.setAttribute(EDIT_MARK, "");
        saveButton = save ?? saveButton;
        if (hasDeadline) localStorage.setItem(googleDeadline(), "1");
        // Google's own dropdown says which list the task is going to.
        if (found) {
          const list = found.list === stored.list ? undefined : found.list;

          if (values.list !== list) draft.set("list", list);
        }
      }

      const { task, settings: shown } = withDraft(stored, settings, draft.of(stored.id));
      const colour = colourFor(task, shown);
      const signature = [locale(), isEditor, Boolean(found), hasDeadline, task.id, task.isCopy, shown.taskFields, shown.singleTaskColours, colour, shown.priorities[task.id], !isEditor && task.deadline].join(" ");
      let row = dialog.querySelector(`.${ROW}`);

      count += 1;
      dialog.setAttribute(DETAILS_MARK, task.id);
      dialog.toggleAttribute(COPY_MARK, Boolean(task.isCopy));

      if (row?.dataset.task !== signature) {
        const focused = dialog.contains(document.activeElement) ? document.activeElement.dataset.focus : undefined;
        const lines = isEditor
          ? [!found && shown.singleTaskColours && element("div", { class: "powertasks-line powertasks-own-colour" }, element("span")),
            ...editorLines(task, shown, { onPick: (field, value) => draft.set(field, value), hasDeadline })]
          : cardLines(task, shown);
        const next = element("div", { class: `${ROW}${isEditor ? " powertasks-editor" : ""}`, "data-task": signature }, ...lines);

        // Calendar's own shortcuts must not take what is typed here; Escape still closes the box.
        next.onkeydown = (event) => event.key !== "Escape" && event.stopPropagation();
        row?.remove();
        row = next;
        // Keeps focus inside the box, so Escape still closes it.
        if (focused !== undefined) queueMicrotask(() => dialog.querySelector(`[data-focus="${focused}"],[data-focus="${focused.split("-")[0]}"]`)?.focus());
      }

      if (found) {
        if (found.row.nextElementSibling !== row) found.row.after(row);
      } else if (save || !isEditor || !row.isConnected) insertIntoCard(dialog, row, save);
      if (isEditor) placeColour(dialog, found, row, task, shown, (field, value) => draft.set(field, value));

      const square = !isEditor && titleSquare(dialog);

      if (square && colour) {
        square.setAttribute(SQUARE, "");
        dialog.style.setProperty("--powertasks-colour", colour);
      }
    }

    if (!isEditing) {
      saveButton = null;
      draft.close();
    }
    if (count < openCount) onClose();
    openCount = count;
  }

  return { update, draft };
}
