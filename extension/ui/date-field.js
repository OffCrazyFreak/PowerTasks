import { isTypedOut } from "../shared/dates.js";
import { element } from "./dom.js";

export const DATE_CSS = `
.powertasks-date{display:inline-flex;align-items:center;height:40px;max-width:100%;border:0;border-bottom:2px solid transparent;border-radius:4px;padding:0 12px 0 16px;box-sizing:border-box;
  background:var(--pt-field);color:var(--pt-dim);font:14px/20px "Google Sans Text","Google Sans",Roboto,system-ui,sans-serif;cursor:pointer}
.powertasks-date:hover{background-image:linear-gradient(#8881,#8881)}
.powertasks-date:focus-visible{border-bottom-color:var(--pt-acc)}
`;

// A date field changes with every digit typed, so only a whole date is taken.
export function dateField({ label, value = "", focus, name, onPick }) {
  return element("input", {
    type: "date", class: "powertasks-date", min: "2000-01-01", name, "data-focus": focus, "aria-label": label, value,
    onchange: (event) => event.isTrusted && isTypedOut(event.currentTarget.value) && onPick?.(event.currentTarget.value),
  });
}
