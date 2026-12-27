import { CHIP, CHIP_KEY_ATTRIBUTE, DETAILS_MARK, isChipOf } from "../shared/calendar-format.js";

const PATIENCE_MS = 15000;

// A chip inside an open task box is not the one to press.
const chipOf = (task) => [...document.querySelectorAll(CHIP)].find((chip) => !chip.closest(`[${DETAILS_MARK}]`)
  && isChipOf(chip.getAttribute(CHIP_KEY_ATTRIBUTE), task));

// Presses the task's chip, which opens Calendar's own box for it. False when it is not on the page.
export function showTask(task) {
  const chip = chipOf(task);

  chip?.click();

  return Boolean(chip);
}

// Calendar draws its chips a while after the page loads.
export function showTaskWhenDrawn(task, signal) {
  if (signal.aborted || showTask(task)) return;

  const observer = new MutationObserver(() => showTask(task) && stop());
  const timer = setTimeout(stop, PATIENCE_MS);

  function stop() {
    observer.disconnect();
    clearTimeout(timer);
  }

  observer.observe(document.documentElement, { subtree: true, childList: true });
  signal.addEventListener("abort", stop, { once: true });
}
