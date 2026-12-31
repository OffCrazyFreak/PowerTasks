import { cellAt, chipKeyOf, DAY_CELL, dayOfCell, DEADLINE_CHIP, GHOST_CLASS, isOnGrid, STACKED_MARK } from "../shared/calendar-format.js";
import { t } from "../shared/i18n/index.js";
import { element } from "../ui/dom.js";

// Calendar moves tasks and events by drag but refuses deadlines, so this does it in the same way.
const DRAGGED_MARK = "data-powertasks-dragging";
const THRESHOLD = 3;

const dayCellAt = (x, y) => (isOnGrid(document.elementFromPoint(x, y)) ? cellAt([...document.querySelectorAll(DAY_CELL)], x, y) : null);

function ghostOf(chip) {
  const ghost = chip.cloneNode(true);
  const { width, height } = chip.getBoundingClientRect();

  // Calendar's layout and ours must not mistake the copy for a real entry.
  ghost.removeAttribute(STACKED_MARK);
  ghost.classList.add(GHOST_CLASS);
  Object.assign(ghost.style, { font: getComputedStyle(chip).font, width: `${width}px`, height: `${height}px` });
  document.body.append(ghost);

  return ghost;
}

// Kept until Calendar has drawn the entry on its new day, so it does not jump back in between.
function whenRedrawn(chip, from, done) {
  const startedAt = Date.now();
  const timer = setInterval(() => {
    const { left, top } = chip.getBoundingClientRect();

    if (chip.isConnected && left === from.left && top === from.top && Date.now() - startedAt < 5000) return;
    clearInterval(timer);
    done();
  }, 100);
}

function showMoved(undo) {
  document.querySelector(".powertasks-moved-toast")?.remove();

  const button = element("button", { type: "button", text: t("common.undo"), onclick: () => {
    toast.remove();
    undo();
  } });
  const toast = element("div", { class: "powertasks-toast powertasks-moved-toast", role: "status" },
    element("p", { text: t("drag.deadlineMoved") }), button);

  document.body.append(toast);
  setTimeout(() => toast.remove(), 8000);
}

export function watchDeadlineDrag({ signal, findTask, save }) {
  let drag = null;
  // A press that starts nothing; its release is still kept from Calendar.
  let isHeld = false;
  // The latest save asked for on each task, so an earlier one that ends late changes nothing.
  const latest = new Map();

  // Noted on the task in use at once and again when saved, as the data can be replaced or go unread.
  function write(key, id, day, last) {
    const turn = Symbol(id);
    const note = (value) => {
      const task = findTask(key);

      if (task && latest.get(id) === turn) task.deadline = value;
    };

    latest.set(id, turn);
    note(day);

    return save(id, day).then(() => note(day), (error) => {
      note(last);
      throw error;
    });
  }

  function unmark() {
    drag.chip.removeAttribute(DRAGGED_MARK);
    document.documentElement.style.cursor = "";
  }

  function end() {
    drag.ghost?.remove();
    unmark();
    drag = null;
  }

  // The click that follows a release must not reach Calendar.
  function swallowClick() {
    const swallow = (event) => event.stopImmediatePropagation();

    window.addEventListener("click", swallow, { capture: true });
    setTimeout(() => window.removeEventListener("click", swallow, { capture: true }));
  }

  function move({ clientX: x, clientY: y }) {
    if (!drag.ghost) {
      if (Math.hypot(x - drag.x, y - drag.y) <= THRESHOLD) return;
      drag.box = drag.chip.getBoundingClientRect();
      drag.origin = dayCellAt(drag.box.x + drag.box.width / 2, drag.box.y + drag.box.height / 2)?.getBoundingClientRect();
      drag.ghost = ghostOf(drag.chip);
      drag.chip.setAttribute(DRAGGED_MARK, "");
      document.documentElement.style.cursor = "grabbing";
    }

    drag.target = dayCellAt(x, y);
    const cell = drag.target?.getBoundingClientRect();
    const { box, origin } = drag;
    const left = cell && origin ? cell.left + box.left - origin.left : box.left + x - drag.x;
    const top = cell && origin ? cell.top + box.top - origin.top : box.top + y - drag.y;

    Object.assign(drag.ghost.style, { left: `${left}px`, top: `${top}px` });
  }

  function drop() {
    const { chip, box, ghost, target, task } = drag;
    const day = target && dayOfCell(target);

    if (!day || day === task.deadline) return end();

    drag = null;
    document.documentElement.style.cursor = "";

    const settle = () => {
      ghost.remove();
      chip.removeAttribute(DRAGGED_MARK);
    };

    const previous = task.deadline;
    const key = chipKeyOf(chip);

    write(key, task.id, day, previous).then(() => {
      // Removed or updated meanwhile, nothing may be added to the page.
      if (signal.aborted) return settle();
      whenRedrawn(chip, box, settle);
      showMoved(() => write(key, task.id, previous, day).catch(() => {}));
    }, settle);
  }

  function listen(name, handle) {
    window.addEventListener(name, handle, { capture: true, signal });
  }

  listen("mousedown", (event) => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

    // A release the page never saw must not hold back a later one.
    isHeld = false;
    const chip = event.target.closest?.(DEADLINE_CHIP);
    const task = chip && findTask(chipKeyOf(chip));

    if (drag) end();
    if (!task?.deadline) return;
    // Held back from Calendar, which would start its own drag and then refuse it.
    event.stopImmediatePropagation();
    event.preventDefault();
    // Still being saved: its date here is the old one, so it waits.
    isHeld = chip.hasAttribute(DRAGGED_MARK);
    if (isHeld) return;
    drag = { chip, task, x: event.clientX, y: event.clientY };
  });

  listen("mousemove", (event) => {
    if (!drag) return;
    // Released where the page could not see it.
    if (!(event.buttons & 1)) return end();
    if (!drag.isCancelled) move(event);
    if (drag.ghost) event.stopImmediatePropagation();
  });

  listen("mouseup", (event) => {
    if (isHeld && event.button === 0) {
      isHeld = false;
      event.stopImmediatePropagation();

      return swallowClick();
    }
    if (!drag || event.button !== 0) return;
    if (!drag.ghost) return end();
    event.stopImmediatePropagation();
    // The view can change under a still pointer, so the day is read where it is let go.
    if (!drag.isCancelled) move(event);
    swallowClick();
    if (drag.isCancelled) return end();
    drop();
  });

  listen("keydown", (event) => {
    if (!drag?.ghost || event.key !== "Escape") return;
    event.stopImmediatePropagation();
    // Still held, so the release is kept from Calendar too, which would take it as a click on the day.
    drag.isCancelled = true;
    drag.ghost.remove();
    unmark();
  });

  signal.addEventListener("abort", () => drag && end(), { once: true });
}
