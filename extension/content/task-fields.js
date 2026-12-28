import { colourPicker } from "../ui/colour-picker.js";
import { dateField } from "../ui/date-field.js";
import { element } from "../ui/dom.js";
import { line } from "../ui/line.js";
import { priorityIcon, priorityPicker } from "../ui/priority-picker.js";
import { locale, t } from "../shared/i18n/index.js";

export function priorityLine(priority) {
  return line(priorityIcon(priority), element("span", { text: t(`priority.mark.${priority}`) }));
}

export function deadlineLine(day) {
  const text = new Intl.DateTimeFormat(locale(), { dateStyle: "full", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

  return line("◎", element("span", { text }));
}

// What the editor adds to Google's own, one builder for each of PowerTasks' fields.
export const EDITOR_FIELDS = {
  priority: (value, onPick) => priorityPicker(value, onPick),
  deadline: (value, onPick) => line("◎", dateField({ label: t("details.deadline"), value, focus: "deadline", onPick })),
  colour: (value, onPick) => colourPicker({ id: "colour", value, resetLabel: t("task.useListColour"), onPick }),
};
