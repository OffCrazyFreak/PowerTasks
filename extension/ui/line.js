import { element } from "./dom.js";

export const LINE_CSS = `
.powertasks-line{display:grid;grid-template-columns:20px minmax(0,1fr);column-gap:20px;align-items:center;min-height:32px}
.powertasks-line>span:not(.powertasks-icon){color:var(--pt-text)}
.powertasks-icon{display:flex;justify-content:center;font-size:20px;color:var(--pt-dim)}
`;

// Google's rows: an icon in the first column, the value in the second.
export const line = (icon, value, extra = "") => element("div", { class: `powertasks-line ${extra}` }, element("span", { class: "powertasks-icon" }, icon), value);
