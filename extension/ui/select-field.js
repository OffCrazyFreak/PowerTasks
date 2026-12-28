import { dropdown } from "./dropdown.js";
import { element } from "./dom.js";

// A list of choices to pick one from. An option may carry an `icon`, built anew for each place it shows.
export function selectField({ id, label, value, options, onPick, face }) {
  const chosen = options.find((option) => option.value === value) ?? options[0];
  const parts = (option) => [option.icon?.(), element("span", { text: option.label })];
  const buttons = options.map((option) => element("button", {
    type: "button", role: "option", "data-focus": `${id}-${option.value}`, "aria-selected": String(option === chosen),
    onclick: (event) => event.isTrusted && onPick(option.value),
  }, ...parts(option)));

  return dropdown({
    id, label, value: chosen?.label,
    face: face?.(chosen) ?? (chosen ? parts(chosen) : []),
    content: element("div", { role: "listbox", "aria-label": label }, ...buttons),
  });
}

function dot(colour) {
  const node = element("i");

  node.style.background = colour ?? "";

  return node;
}

// Task lists as choices, each with its list's colour.
export const listOptions = (lists, settings) => lists.map(({ id, title }) => ({ value: id, label: title, icon: () => dot(settings.lists[id]?.colour) }));
