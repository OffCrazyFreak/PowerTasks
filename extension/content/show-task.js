import { taskChipSelector } from "../shared/calendar-format.js";

const PATIENCE_MS = 15000;

const chipOf = (webId) => document.querySelector(taskChipSelector(webId));

// Presses the task's chip, which opens Calendar's own box for it. False when it is not on the page.
export function showTask(webId) {
  const chip = chipOf(webId);

  chip?.click();

  return Boolean(chip);
}

// Calendar draws its chips a while after the page loads.
export function showTaskWhenDrawn(webId, signal) {
  if (showTask(webId)) return;

  const observer = new MutationObserver(() => showTask(webId) && stop());
  const timer = setTimeout(stop, PATIENCE_MS);

  function stop() {
    observer.disconnect();
    clearTimeout(timer);
  }

  observer.observe(document.documentElement, { subtree: true, childList: true });
  signal.addEventListener("abort", stop, { once: true });
}
