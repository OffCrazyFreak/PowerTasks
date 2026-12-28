import { CHOICES } from "../../shared/settings.js";
import { element } from "../../ui/dom.js";
import { choiceRow, subRows, toggleRow } from "./setting-row.js";
import { icon, preview } from "./preview.js";
import { t } from "../../shared/i18n/index.js";

export function deadlinesSection(overview, actions) {
  const toggle = (...row) => toggleRow(overview, actions, ...row);

  return [
    !overview.settings.enabled && element("p", { class: "note warning", text: t("deadlines.off") }),
    toggle("deadlineWarning", t("deadlines.flag"), t("deadlines.flagHint")),
    subRows(overview.settings.deadlineWarning,
      choiceRow(overview, actions, "lateStyle", t("deadlines.style"), t("deadlines.styleHint"), CHOICES.lateStyle,
        Object.fromEntries(CHOICES.lateStyle.map((choice) => [choice, t(`deadlines.style.${choice}`)])))),
    toggle("dueEdge", t("deadlines.edge"), t("deadlines.edgeHint")),
  ];
}

// Calendar's own deadline entry is red, with a target and no tick.
function dueEntry() {
  const fill = element("div", { class: "sample due", role: "button" }, element("span", { class: "tick" }, icon({ isTarget: true })),
    element("span", { class: "name" }, element("span", { text: t("sample.dueEntry") })));

  return element("div", { class: "slot" }, element("div", { "data-eventchip": "", "data-eventid": "tasks_/dl_sample" }, fill));
}

export function deadlinesPreview(overview) {
  return preview(overview, [
    { key: "tasks_late", title: t("sample.past"), task: { due: "2026-06-10", deadline: "2026-06-07" } },
    { key: "tasks_/dl_sample", title: "", task: { due: "2026-06-10", deadline: "2026-06-07" }, isGone: true },
    { key: "tasks_ontime", title: t("sample.inTime"), task: { due: "2026-06-10", deadline: "2026-06-20" } },
  ], { scope: "#deadlines", extra: [dueEntry()] });
}
