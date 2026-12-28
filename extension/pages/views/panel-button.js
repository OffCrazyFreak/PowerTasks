import { element } from "../../ui/dom.js";
import { t } from "../../shared/i18n/index.js";

// Opera has Firefox's sidebar object without open(), and opens Chrome's side panel instead.
const sidebar = globalThis.browser?.sidebarAction?.open ? globalThis.browser.sidebarAction : null;
let windowId;

// Read early, because opening the panel is only allowed straight from the click.
chrome.windows?.getCurrent().then((window) => { windowId = window.id; });

export function panelButton() {
  if (!chrome.sidePanel?.open && !sidebar) return null;

  return element("button", {
    type: "button", class: "text", "data-focus": "panel", text: t("popup.sidePanel"),
    onclick: async () => {
      if (sidebar) await sidebar.open();
      else await chrome.sidePanel.open({ windowId });
      window.close();
    },
  });
}
