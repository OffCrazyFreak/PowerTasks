// A finished or past task may be tucked into Calendar's own summary, so only open ones from today on count.
import { t } from "./i18n/index.js";

function expectsChips({ tasks, settings, view, today }) {
  // Month view is passed as no view, as it can tuck every task behind "+N more".
  if (!view || view.date < today) return false;

  return tasks.some((task) => !task.done && task.due === view.date && settings.lists[task.list]?.shown !== false);
}

export function warningFor({ lost, isUnpainted, chipCount, isRead, settings, tasks, view, today }) {
  if (!settings.enabled || !isRead) return null;

  if (lost > 0) {
    return { kind: "unmatched", message: t("warning.lost", { count: lost }) };
  }
  if (isUnpainted) {
    return { kind: "unpainted", message: t("warning.unpainted") };
  }
  if (chipCount === 0 && expectsChips({ tasks, settings, view, today })) {
    return { kind: "noChips", message: t("warning.noChips") };
  }

  return null;
}
