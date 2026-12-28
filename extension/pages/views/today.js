import { searchTasks, todayGroups } from "../../shared/task-groups.js";
import { element } from "../../ui/dom.js";
import { taskRow } from "./task-row.js";
import { t } from "../../shared/i18n/index.js";

const MOST_FOUND = 50;

function group(title, tasks, data, action, kind = "") {
  if (!tasks.length) return [];

  return [element("h2", { class: kind }, element("span", { text: title }), action),
    element("ul", { class: "scroll" }, ...tasks.map((task) => taskRow(task, data)))];
}

export function todayView(data, { onMoveAll, onAdd }) {
  const { late, today } = todayGroups(data.tasks, data.settings, data.today);
  const moveAll = onMoveAll && element("button", { type: "button", class: "text", "data-focus": "move-all", text: t("common.moveToToday"), onclick: onMoveAll });

  return element("div", { class: "today" },
    ...group(t("today.late"), late, data, moveAll, "late"),
    ...group(t("today.today"), today, data),
    !late.length && !today.length && element("p", { class: "empty dim", text: t("today.empty") }),
    element("button", { type: "button", class: "text add", "data-focus": "add", text: t("today.add"), onclick: onAdd }));
}

export function searchView(data, query) {
  const { tasks, settings } = data;
  const found = searchTasks(tasks, query, settings);
  const values = { count: found.length, shown: MOST_FOUND };

  return element("div", { class: "found" },
    element("p", { class: "empty dim", role: "status", text: found.length > MOST_FOUND ? t("search.foundShowing", values) : t("search.found", values) }),
    element("ul", { class: "scroll" }, ...found.slice(0, MOST_FOUND).map((task) => taskRow(task, data))));
}
