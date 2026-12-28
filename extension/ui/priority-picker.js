import { PRIORITIES, priorityMark } from "../shared/priority.js";
import { element } from "./dom.js";
import { line } from "./line.js";
import { selectField } from "./select-field.js";
import { t } from "../shared/i18n/index.js";

export const priorityIcon = (priority) => element("img", { alt: "", width: "20", height: "16", src: `data:image/svg+xml,${encodeURIComponent(priorityMark(priority))}` });

export function priorityPicker(current, onPick) {
  const choices = [...Object.keys(PRIORITIES).map((value) => [value, t(`priority.mark.${value}`)]), ["", t("priority.noneChosen")]];
  const options = choices.map(([value, label]) => ({ value, label, icon: () => priorityIcon(value) }));

  return line(priorityIcon(current), selectField({
    id: "priority", label: t("priority.label"), value: current ?? "", options,
    // The row already shows the bars, so the button only says them.
    face: ({ label }) => [element("span", { text: label })],
    onPick: (value) => onPick(value || null),
  }));
}
