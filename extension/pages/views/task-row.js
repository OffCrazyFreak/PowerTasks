import { dayUrl } from "../../shared/calendar-format.js";
import { contrast, mix, strongestTextOn } from "../../shared/colours.js";
import { daysBetween, sinceLabel } from "../../shared/dates.js";
import { ask } from "../../shared/messages.js";
import { PRIORITIES, priorityMark } from "../../shared/priority.js";
import { colourFor } from "../../shared/settings.js";
import { element } from "../../ui/dom.js";
import { colourDot } from "./colour-picker.js";

const FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", weekday: "short", timeZone: "UTC" });

export const shortDay = (day) => FORMAT.format(new Date(`${day}T00:00:00Z`));

export function dayLabel({ due, done, since }, today) {
  if (done) return "done";
  if (!due) return "";
  if (since && due === today) return sinceLabel(since, today, "↩");
  if (due < today) return sinceLabel(due, today);

  const ahead = daysBetween(today, due);

  return ahead === 0 ? "today" : ahead === 1 ? "tomorrow" : shortDay(due);
}

function mark(priority) {
  const name = `${PRIORITIES[priority].label} priority`;

  return element("img", { class: "mark", alt: name, title: name, src: `data:image/svg+xml,${encodeURIComponent(priorityMark(priority))}` });
}

export function taskLink(webId) {
  return webId && /^[a-zA-Z0-9_-]+$/.test(webId) ? `https://tasks.google.com/task/${webId}` : "";
}

// A dated task opens on its day in Calendar; one without a date has no place there.
function nameLink({ id, webId, due }, title) {
  const tasksHref = taskLink(webId);

  if (!tasksHref) return null;

  return element("a", {
    href: due ? dayUrl(due) : tasksHref, target: "_blank", rel: "noreferrer", text: title, "data-focus": `task-${id}`,
    onclick: due && (async (event) => {
      // Modified clicks keep opening the day in a new tab or window.
      if (event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      // The link itself still opens the day when the background cannot.
      const isOpened = await ask("openTask", { id }).catch(() => false);

      if (!isOpened) window.open(dayUrl(due));
      if (!new URLSearchParams(location.search).has("panel")) window.close();
    }),
  });
}

export function hoverColour(colour, surface) {
  const text = strongestTextOn(surface);
  const resting = text === "#ffffff" ? "#e3e3e3" : "#1f1f1f";
  for (const share of [1, 0.8, 0.6, 0.4]) {
    const candidate = mix(colour, text, share);
    if (contrast(candidate, surface) >= 4.5 && contrast(candidate, resting) >= 1.3) return candidate;
  }
  return text === "#ffffff" ? "#a8c7fa" : "#0b57d0";
}

export function taskRow(task, { settings, today, actions, surface }, checkbox) {
  const priority = settings.priorities[task.id];
  const colour = colourFor(task, settings);
  const title = task.title || "(no title)";
  const link = nameLink(task, title);
  if (link && colour) link.style.setProperty("--task-colour", surface ? hoverColour(colour, surface) : colour);

  const dot = settings.singleTaskColours ? colourDot({
    id: `colour-${task.id}`, label: `Colour of ${title}`, value: colour,
    resetLabel: "Use the list colour", draw: actions.draw,
    onPick: (next) => actions.run("setTaskColour", {
      taskId: task.id, colour: !settings.taskColours[task.id] && next === colour ? null : next,
    }),
  }) : element("i", { class: "dot", style: `background:${colour ?? "transparent"}` });

  return element("li", { class: task.done ? "off" : "" }, checkbox, dot,
    element("b", { title }, link || title), priority && mark(priority),
    element("span", { class: "dim", text: dayLabel(task, today) }));
}
