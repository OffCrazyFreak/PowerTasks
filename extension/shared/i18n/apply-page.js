import { locale, t } from "./index.js";

const ATTRIBUTES = { "data-i18n-placeholder": "placeholder", "data-i18n-label": "aria-label" };

// Puts the chosen language into a page's own markup.
export function applyPage(root) {
  if (root.documentElement) root.documentElement.lang = locale();

  for (const node of root.querySelectorAll("[data-i18n]")) node.textContent = t(node.dataset.i18n);
  for (const [marker, attribute] of Object.entries(ATTRIBUTES)) {
    for (const node of root.querySelectorAll(`[${marker}]`)) node.setAttribute(attribute, t(node.getAttribute(marker)));
  }
}
