import { COLOUR_MENU_CSS } from "./colour-menu.js";
import { DATE_CSS } from "./date-field.js";
import { element } from "./dom.js";
import { DROPDOWN_CSS } from "./dropdown.js";
import { LINE_CSS } from "./line.js";
import { TOKEN_CSS } from "./tokens.js";

export const UI_CSS = TOKEN_CSS + LINE_CSS + DROPDOWN_CSS + DATE_CSS + COLOUR_MENU_CSS;

// For the extension's own pages; Calendar gets the same rules with its other page styles.
export function addUiStyles() {
  document.head.append(element("style", { text: UI_CSS }));
}
