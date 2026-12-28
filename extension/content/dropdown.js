import { element } from "../ui/dom.js";

const GAP = 4;

// Below the button where there is room, above it otherwise, like Google's own menus.
function place(button, menu) {
  const at = button.getBoundingClientRect();
  const height = menu.offsetHeight;
  const below = at.bottom + height <= innerHeight;

  menu.style.top = `${Math.max(GAP, below ? at.bottom : at.top - height)}px`;
  menu.style.left = `${Math.max(GAP, Math.min(at.left, innerWidth - menu.offsetWidth - GAP))}px`;
  menu.style.minWidth = `${at.width}px`;
}

function moveFocus(menu, step) {
  const items = [...menu.querySelectorAll("button,input")];
  const at = items.indexOf(document.activeElement);

  items[(at + step + items.length) % items.length]?.focus();
}

// A button that opens a menu in the browser's top layer, so the popup's box never clips it.
export function dropdown({ id, label, value = "", face, content, popup = "listbox" }) {
  const menu = element("div", { class: "powertasks-pop", popover: "auto", id: `powertasks-${id}` }, content);
  const button = element("button", { type: "button", class: "powertasks-dd", "data-focus": id, "aria-label": value ? `${label}: ${value}` : label, title: label, "aria-haspopup": popup, "aria-expanded": "false" },
    ...face, element("b", { "aria-hidden": "true" }));

  button.onclick = () => menu.togglePopover();
  // Any pick closes it, the current one included.
  menu.onclick = (event) => event.target.closest("button") && menu.hidePopover();
  menu.ontoggle = (event) => {
    const isOpen = event.newState === "open";

    button.setAttribute("aria-expanded", String(isOpen));
    if (!isOpen) return;
    place(button, menu);
    (menu.querySelector('[aria-selected="true"],[aria-pressed="true"]') ?? menu.querySelector("button"))?.focus();
  };

  const box = element("span", { class: "powertasks-select" }, button, menu);

  // Calendar's shortcuts must not take keys meant for this, and Escape closes only the menu.
  box.onkeydown = (event) => {
    if (!menu.matches(":popover-open")) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        menu.showPopover();
      }
      if (event.key !== "Escape") event.stopPropagation();

      return;
    }

    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];

    if (step) moveFocus(menu, step);
    if (step || event.key === "Escape") event.preventDefault();
    if (event.key === "Escape") {
      menu.hidePopover();
      button.focus();
    }
    event.stopPropagation();
  };

  return box;
}
