import { colourPicker } from "../../ui/colour-picker.js";
import { element } from "../../ui/dom.js";
import { switchControl } from "../../ui/controls.js";
import { eyeIcon } from "../eye-icon.js";
import { t } from "../../shared/i18n/index.js";

let expanded = "";

function listRow(list, settings, actions) {
  const { colour, shown, move = true } = settings.lists[list.id] ?? { shown: true };
  const open = expanded === list.id;
  const dot = colourPicker({
    id: `list-${list.id}`, label: t("lists.colourOf", { name: list.title }), value: colour, bare: "dot", isTyped: true,
    onPick: (next) => actions.changeList(list.id, { colour: next }),
  });
  const eye = element("button", {
    type: "button", class: "eye", "data-focus": `eye-${list.id}`,
    "aria-label": t("lists.show", { name: list.title }), "aria-pressed": String(shown),
    onclick: () => actions.changeList(list.id, { shown: !shown }),
  }, eyeIcon(shown));
  const toggle = element("button", {
    type: "button", class: "list-name", "data-focus": `list-options-${list.id}`, "aria-expanded": String(open),
    onclick: () => {
      expanded = open ? "" : list.id;
      actions.draw();
    },
  }, element("b", { text: list.title }), element("span", { class: "dim", text: t("lists.open", { count: list.open }) }));

  return element("li", { class: shown ? "list" : "list off" }, dot, toggle, eye,
    open && element("div", { class: "list-options" }, element("span", { text: t("lists.moveWhen") }),
      switchControl({ id: `move-${list.id}`, label: t("lists.moveOf", { name: list.title }), isOn: move,
        onChange: (next) => actions.changeList(list.id, { move: next }) })));
}

export const listsView = (lists, settings, actions) => element("ul", {}, ...lists.map((list) => listRow(list, settings, actions)));
