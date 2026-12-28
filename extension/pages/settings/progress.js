import { isNumberFor, NUMBERS } from "../../shared/settings.js";
import { switchControl } from "../../ui/controls.js";
import { element } from "../../ui/dom.js";
import { settingRow, subRows } from "./setting-row.js";
import { dateLocale, t } from "../../shared/i18n/index.js";

const shortDay = (day) => new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short", timeZone: "UTC" })
  .format(new Date(`${day}T00:00:00Z`));

function weekChart(weeks) {
  const most = Math.max(...weeks.map(({ count }) => count), 1);
  const bars = weeks.map(({ start, count }, index) => {
    const label = t("progress.weekLabel", { day: shortDay(start), count });
    const bar = element("i");
    // Only this week and the best one carry a number, so the chart stays quiet.
    const isNamed = index === weeks.length - 1 || count === most;

    bar.style.height = `${(count / most) * 100}%`;

    return element("li", { title: label, "aria-label": label },
      element("b", { text: isNamed && count ? String(count) : "" }), element("span", {}, bar),
      element("small", { text: index % 3 === 2 ? shortDay(start) : "" }));
  });

  return element("ol", { class: "chart", "aria-label": t("progress.chart") }, ...bars);
}

function listSplit(lists, settings, byList) {
  const most = Math.max(...Object.values(byList), 1);
  const rows = lists.filter(({ id }) => byList[id]).sort((one, other) => byList[other.id] - byList[one.id]).map(({ id, title }) => {
    const bar = element("i");

    bar.style.width = `${(byList[id] / most) * 100}%`;
    bar.style.background = settings.lists[id]?.colour ?? "";

    return element("li", {}, element("span", { text: title }), element("span", { class: "track" }, bar),
      element("b", { text: String(byList[id]) }));
  });

  return rows.length > 0 && element("ul", { class: "split", "aria-label": t("progress.split") }, ...rows);
}

function goalMeter(done, goal) {
  const bar = element("i");

  bar.style.width = `${Math.min(done / goal, 1) * 100}%`;

  return element("div", { class: "goal" }, element("p", { text: done >= goal ? t("progress.reached", { done }) : t("popup.goalToday", { today: done, goal }) }),
    element("span", {}, bar));
}

export function progressSection({ settings, lists, progress }, actions) {
  const goal = element("input", {
    type: "number", class: "field", min: NUMBERS.dailyGoal[0], max: NUMBERS.dailyGoal[1], value: String(settings.dailyGoal),
    "data-focus": "dailyGoal", "aria-label": t("progress.perDay"),
    onchange: (event) => {
      const value = Number(event.target.value);

      if (isNumberFor("dailyGoal", value)) actions.change({ dailyGoal: value });
      else event.target.value = String(settings.dailyGoal);
    },
  });
  const toggle = switchControl({
    id: "showProgress", label: t("progress.count"), isOn: settings.showProgress,
    onChange: (showProgress) => actions.change({ showProgress }),
  });

  return [
    settingRow(t("progress.count"), t("progress.countHint"), toggle),
    subRows(settings.showProgress,
      settingRow(t("progress.goal"), settings.dailyGoal ? t("progress.goalHint") : t("progress.noGoal"), goal),
      settings.dailyGoal > 0 && goalMeter(progress.today, settings.dailyGoal),
      weekChart(progress.weeks),
      listSplit(lists, settings, progress.byList),
      element("small", { class: "dim", text: t("progress.note") })),
  ];
}
