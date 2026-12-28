import { element } from "./dom.js";

const GAP = 4;

export const DROPDOWN_CSS = `
.powertasks-select{display:inline-flex;justify-self:start;max-width:100%;flex:none}
.powertasks-dd{display:inline-flex;align-items:center;gap:10px;height:40px;max-width:100%;border:0;border-bottom:2px solid transparent;border-radius:4px;padding:0 19px 0 16px;box-sizing:border-box;
  background:var(--pt-field);color:var(--pt-dim);font:14px/20px "Google Sans Text","Google Sans",Roboto,system-ui,sans-serif;cursor:pointer}
.powertasks-dd>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.powertasks-dd>b{flex:none;width:10px;height:5px;margin-inline-start:10px;background:currentColor;clip-path:polygon(0 0,100% 0,50% 100%)}
.powertasks-dd:hover{background-image:linear-gradient(#8881,#8881)}
.powertasks-dd[aria-expanded=true]{border-bottom-color:var(--pt-acc);border-radius:4px 4px 0 0}
.powertasks-dd[aria-expanded=true]>b{background:var(--pt-acc);clip-path:polygon(50% 0,100% 100%,0 100%)}
.powertasks-dd:focus-visible{border-bottom-color:var(--pt-acc)}
.powertasks-dd i,.powertasks-pop [role=option]>i{flex:none;width:14px;height:14px;border-radius:50%}
.powertasks-pop{position:fixed;inset:auto;margin:0;border:0;border-radius:4px;padding:8px 0;max-height:60vh;overflow:auto;
  background:var(--pt-menu);color:var(--pt-text);box-shadow:0 2px 6px 2px #0004,0 1px 2px #0004;font:14px/20px "Google Sans Text","Google Sans",Roboto,system-ui,sans-serif}
.powertasks-pop [role=option]{display:flex;align-items:center;gap:12px;width:100%;min-height:40px;border:0;border-radius:0;padding:8px 16px;background:none;color:inherit;font:inherit;text-align:start;white-space:nowrap;cursor:pointer}
.powertasks-pop [role=option]:is([aria-selected=true],:hover,:focus-visible){background:var(--pt-field)}
.powertasks-pop [role=option]:focus-visible{outline:2px solid var(--pt-acc);outline-offset:-2px}
`;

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

// Handlers find their nodes from the event, as a redraw can move them onto older nodes.
function onToggle(event) {
  const menu = event.currentTarget;
  const button = menu.previousElementSibling;
  const isOpen = event.newState === "open";

  button.setAttribute("aria-expanded", String(isOpen));
  if (!isOpen) return;

  const listening = new AbortController();
  // A redraw can remove an open menu, which fires no toggle event.
  const follow = () => (menu.isConnected ? place(button, menu) : listening.abort());

  follow();
  // The toolbar menu grows to make room once a list is open, and the button can scroll away.
  window.addEventListener("resize", follow, { signal: listening.signal });
  window.addEventListener("scroll", follow, { signal: listening.signal, capture: true, passive: true });
  menu.addEventListener("toggle", () => listening.abort(), { once: true });
  (menu.querySelector('[aria-selected="true"],[aria-pressed="true"]') ?? menu.querySelector("button"))?.focus();
}

// Calendar's shortcuts must not take keys meant for this, and Escape closes only the menu.
function onKeyDown(event) {
  const [button, menu] = event.currentTarget.children;

  if (!menu.matches(":popover-open")) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      menu.showPopover();
    }
    if (event.key !== "Escape") event.stopPropagation();

    return;
  }

  // Arrows move the caret while something is typed.
  const isTyping = event.target.matches('input[type="text"]') && ["ArrowLeft", "ArrowRight"].includes(event.key);
  const step = !isTyping && { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];

  if (step) moveFocus(menu, step);
  if (step || event.key === "Escape") event.preventDefault();
  if (event.key === "Escape") {
    menu.hidePopover();
    button.focus();
  }
  event.stopPropagation();
}

// A button that opens a menu in the browser's top layer, so no box around it clips it.
// `bare` names the class of a button that draws itself, such as a colour dot.
export function dropdown({ id, label, value = "", face = [], content, popup = "listbox", bare }) {
  const menu = element("div", { class: "powertasks-pop", popover: "auto", id: `powertasks-${id}` }, content);
  const button = element("button", { type: "button", class: bare ?? "powertasks-dd", "data-focus": id, "aria-label": value ? `${label}: ${value}` : label, title: label, "aria-haspopup": popup, "aria-expanded": "false" },
    ...face, !bare && element("b", { "aria-hidden": "true" }));

  button.onclick = (event) => event.currentTarget.nextElementSibling.togglePopover();
  // Any pick closes it, the current one included. Apply closes it only once the typed colour is valid.
  menu.onclick = (event) => event.target.closest("button:not(.apply)") && event.currentTarget.hidePopover();
  menu.ontoggle = onToggle;

  const box = element("span", { class: "powertasks-select" }, button, menu);

  box.onkeydown = onKeyDown;

  return box;
}
