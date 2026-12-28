import { CHOICES, isNumberFor, NUMBERS } from "../../shared/settings.js";
import { segmented } from "../../ui/controls.js";
import { element } from "../../ui/dom.js";
import { chip, sampleColours } from "./preview.js";
import { settingRow, subRows, toggleRow } from "./setting-row.js";
import { dateLocale, t } from "../../shared/i18n/index.js";

const clock = (hour) => (hour ? `${String(hour).padStart(2, "0")}:00` : t("moving.atStart"));

export function movingSection(overview, actions) {
  const toggle = (...row) => toggleRow(overview, actions, ...row);
  const { settings } = overview;
  const [first, last] = NUMBERS.moveHour;
  const hour = element("select", { class: "field", "data-focus": "moveHour", "aria-label": t("moving.notBefore"), onchange: (event) => actions.change({ moveHour: Number(event.target.value) }) },
    ...Array.from({ length: last - first + 1 }, (_, value) => element("option", { value: String(value), selected: value === settings.moveHour, text: clock(value) })));
  const age = element("input", {
    type: "number", class: "field", min: NUMBERS.maxAge[0], max: NUMBERS.maxAge[1], value: String(settings.maxAge),
    "data-focus": "maxAge", "aria-label": t("moving.days"),
    onchange: (event) => {
      const value = Number(event.target.value);

      if (isNumberFor("maxAge", value)) actions.change({ maxAge: value });
      else event.target.value = String(settings.maxAge);
    },
  });

  return [
    toggle("autoMove", t("moving.auto"), t("moving.autoHint")),
    subRows(settings.autoMove,
      settingRow(t("moving.notBefore"), t("moving.notBeforeHint"), hour),
      toggle("skipWeekends", t("moving.weekends"), t("moving.weekendsHint"))),
    settingRow(t("moving.age"), t("moving.ageHint"), age),
    settingRow(t("moving.repeating"), t(`moving.hint.${settings.repeating}`), segmented({
      id: "repeating", label: t("moving.repeating"), options: CHOICES.repeating, value: settings.repeating,
      labels: Object.fromEntries(CHOICES.repeating.map((choice) => [choice, t(`moving.repeating.${choice}`)])),
      // The one choice that loses tasks for good is asked about first.
      onChange: (repeating) => (repeating !== "series" || settings.repeating === "series" || confirm(t("moving.restartWarning"))) && actions.change({ repeating }),
    })),
    toggle("moveDeadline", t("moving.deadline"), t("moving.deadlineHint")),
    toggle("moveButton", t("moving.button"), t("moving.buttonHint")),
  ];
}

export function movingPreview(overview) {
  const { autoMove, moveDeadline, maxAge, moveHour, skipWeekends, repeating } = overview.settings;
  const daily = moveHour ? t("moving.movedFrom", { time: clock(moveHour) }) : t("moving.movedAtStart");
  const when = !autoMove ? t("moving.afterButton") : skipWeekends ? t("moving.noWeekends", { label: daily }) : daily;
  const [blue, green] = sampleColours(overview);
  const task = (name, title, colour, isGone, note) => chip({ key: `move_${name}`, title, colour, isGone, note });
  const weekly = task("weekly", t("sample.weekly"), green, false, repeating === "series" ? t("sample.weeklyNow") : "");
  const due = (date) => t("sample.due", { day: new Intl.DateTimeFormat(dateLocale(), { weekday: "short", timeZone: "UTC" }).format(new Date(date)) });
  const day = (label, ...chips) => element("div", { class: "day", "aria-hidden": "true" }, element("p", { class: "dim", text: label }), ...chips);

  return element("div", { class: "days stacked" },
    day(t("sample.earlier"), task("older", t("sample.older", { days: maxAge }), green, false), repeating === "off" && weekly),
    day(when, task("bank", t("sample.bank"), blue, false, due(moveDeadline ? "2026-06-08" : "2026-06-12")), task("planned", t("sample.planned"), green, false),
      repeating !== "off" && weekly));
}
