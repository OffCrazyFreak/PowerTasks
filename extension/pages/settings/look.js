import { CHOICES } from "../../shared/settings.js";
import { element } from "../../ui/dom.js";
import { choiceRow, subRows, toggleRow } from "./setting-row.js";
import { nameDemo } from "./name-demo.js";
import { preview } from "./preview.js";
import { dateLocale, t } from "../../shared/i18n/index.js";

const TODAY = "2026-06-10";
const TODAY_BEFORE = "2026-06-09";
const labels = (prefix, choices) => Object.fromEntries(choices.map((choice) => [choice, t(`${prefix}.${choice}`)]));

export function lookSection(overview, actions) {
  const toggle = (...row) => toggleRow(overview, actions, ...row);
  const { settings } = overview;

  return [
    toggle("enabled", t("look.enabled"), t("look.enabledHint")),
    subRows(settings.enabled,
      choiceRow(overview, actions, "style", t("look.style"), t("look.styleHint"), CHOICES.style, labels("look.style", CHOICES.style)),
      toggle("fadeFinished", t("look.fade"), t("look.fadeHint")),
      toggle("strikeFinished", t("look.strike"), t("look.strikeHint")),
      toggle("showFirstDay", t("look.firstDay"), t("look.firstDayHint", { day: new Intl.DateTimeFormat(dateLocale(), { weekday: "short", timeZone: "UTC" }).format(new Date(TODAY_BEFORE)) })),
      subRows(settings.showFirstDay,
        toggle("tagBesidePriority", t("look.besidePriority"), t("look.besidePriorityHint"))),
      choiceRow(overview, actions, "priorityMark", t("look.priority"), t("look.priorityHint"), CHOICES.priorityMark,
        labels("look.priority", CHOICES.priorityMark)),
      toggle("taskFields", t("look.fields"), t("look.fieldsHint")),
      toggle("singleTaskColours", t("look.ownColour"), t("look.ownColourHint")),
      choiceRow(overview, actions, "scrollNames", t("look.names"), t("look.namesHint"), CHOICES.scrollNames,
        labels("look.names", CHOICES.scrollNames))),
    toggle("nameTooltip", t("look.tooltip"), t("look.tooltipHint")),
  ];
}

export function lookPreview(overview) {
  const { showFirstDay, singleTaskColours, enabled, scrollNames } = overview.settings;

  const scrolls = overview.settings.scrollNames === "hover" || overview.settings.nameTooltip;

  const tasks = preview(overview, [
    { key: "tasks_open", title: t("sample.open"), task: {} },
    { key: "tasks_long", title: t("sample.long"), task: {} },
    { key: "tasks_moved", title: t("sample.moved"), task: { since: showFirstDay ? "2026-06-09" : "" } },
    { key: "tasks_urgent", title: t("sample.urgent"), task: { since: showFirstDay ? "2026-06-09" : "" }, priority: "urgent" },
    { key: "tasks_own", title: singleTaskColours ? t("sample.own") : t("sample.another"), task: {}, own: singleTaskColours ? "#8e24aa" : "" },
    { key: "tasks_done", title: t("sample.finished"), task: { done: true, due: TODAY } },
  ], { scope: "#look", dayLabel: scrolls ? t("sample.tryName") : "" });

  // Scrolling is part of the task styling, so it stands still while that is off.
  return element("div", { class: "stack" }, tasks, nameDemo({ ...overview.settings, scrollNames: enabled ? scrollNames : "off" }));
}
