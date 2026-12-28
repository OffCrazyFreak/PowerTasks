import { isTypedOut } from "../shared/dates.js";
import { PALETTE } from "../shared/colours.js";
import { PRIORITIES, priorityMark } from "../shared/priority.js";
import { createColourMenu } from "../ui/colour-menu.js";
import { element } from "../ui/dom.js";
import { dropdown } from "./dropdown.js";
import { locale, t } from "../shared/i18n/index.js";

const barsIcon = (priority) => element("img", { alt: "", width: "20", height: "16", src: `data:image/svg+xml,${encodeURIComponent(priorityMark(priority))}` });

// Google's rows: an icon in the first column, the value in the second.
const row = (icon, value, extra = "") => element("div", { class: `powertasks-line ${extra}` }, element("span", { class: "powertasks-icon" }, icon), value);

export function priorityLine(priority) {
  return row(barsIcon(priority), element("span", { text: t(`priority.mark.${priority}`) }));
}

export function deadlineLine(day) {
  const text = new Intl.DateTimeFormat(locale(), { dateStyle: "full", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));

  return row("◎", element("span", { text }));
}

export function colourButton(colour, onPick) {
  const dot = element("i");
  const menu = createColourMenu({ id: "colour", value: colour, resetLabel: t("task.useListColour"), onPick });

  dot.style.background = colour ?? "";

  const name = PALETTE.find((entry) => entry.colour === colour)?.name;

  return dropdown({ id: "colour", label: t("details.colour"), value: name ? t(`colour.${name}`) : colour, popup: "dialog", face: [dot], content: menu });
}

export function priorityPicker(current, onPick) {
  const choices = [...Object.keys(PRIORITIES).map((value) => [value, t(`priority.mark.${value}`)]), ["", t("priority.noneChosen")]];
  const [, chosen] = choices.find(([value]) => value === (current ?? ""));
  const options = choices.map(([value, label]) => element("button", {
    type: "button", role: "option", "data-focus": `priority-${value}`, "aria-selected": String(value === (current ?? "")),
    onclick: (event) => event.isTrusted && onPick(value || null),
  }, barsIcon(value), element("span", { text: label })));

  return row(barsIcon(current), dropdown({
    id: "priority", label: t("priority.label"), value: chosen,
    face: [element("span", { text: chosen })],
    content: element("div", { role: "listbox", "aria-label": t("priority.label") }, ...options),
  }));
}

// A date field changes with every digit typed, so only a whole date is taken.
export function deadlinePicker(day, onPick) {
  const input = element("input", {
    type: "date", class: "powertasks-date", min: "2000-01-01", "data-focus": "deadline", "aria-label": t("details.deadline"), value: day,
    onchange: (event) => event.isTrusted && isTypedOut(input.value) && onPick(input.value),
  });

  return row("◎", input);
}
