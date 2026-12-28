import { element } from "../../ui/dom.js";
import { chip, preview } from "./preview.js";
import { subRows, toggleRow } from "./setting-row.js";
import { t } from "../../shared/i18n/index.js";

export function hidingSection(overview, actions) {
  const toggle = (...row) => toggleRow(overview, actions, ...row);
  const { settings } = overview;
  const peeking = settings.reveal && element("div", { class: "note warning" },
    element("p", { text: t("hiding.peeking") }),
    element("button", { type: "button", class: "tonal", "data-focus": "reveal", text: t("hiding.again"), onclick: () => actions.change({ reveal: false }) }));

  return [
    peeking,
    toggle("hideDone", t("hiding.done"), t("hiding.doneHint")),
    toggle("hidePast", t("hiding.past"), t("hiding.pastHint")),
    subRows(settings.hidePast,
      toggle("keepTodayEvents", t("hiding.today"), t("hiding.todayHint")),
      toggle("keepBirthdays", t("hiding.birthdays"), t("hiding.birthdaysHint"))),
  ];
}

export function hidingPreview(overview) {
  const { enabled, hideDone, hidePast, keepTodayEvents, keepBirthdays, reveal } = overview.settings;
  const past = hidePast && !reveal;
  const event = (name, isGone, colour, note) => chip({ key: `sample_${name}`, title: t(`sample.${name}`), colour, isGone, note });
  const yesterday = preview(overview, [], {
    scope: "#hiding",
    dayLabel: t("sample.yesterday"),
    extra: [event("dentist", past, "#8e6aa8", "10:00"), event("birthday", past && !keepBirthdays, "#7d6fa0")],
  });
  const today = preview(overview, [
    { key: "tasks_done", title: t("sample.finished"), task: { done: true }, isGone: enabled && hideDone && !reveal },
    { key: "tasks_open", title: t("sample.open"), task: {} },
  ], {
    scope: "#hiding",
    dayLabel: t("sample.today"),
    extra: [event("morning", past && !keepTodayEvents, "#8e6aa8", "09:00"), event("dinner", false, "#8e6aa8", "20:00")],
  });

  return element("div", { class: "days" }, yesterday, today);
}
