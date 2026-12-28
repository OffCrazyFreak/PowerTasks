import { element } from "../../ui/dom.js";
import { settingRow } from "./setting-row.js";
import { t } from "../../shared/i18n/index.js";

function whereToChange(agent) {
  if (agent.includes("Firefox")) return t("shortcuts.firefox");

  const scheme = agent.includes("OPR/") ? "opera" : agent.includes("Edg/") ? "edge" : "chrome";

  return t("shortcuts.chrome", { address: `${scheme}://extensions/shortcuts` });
}

export function shortcutsSection(commands) {
  const row = (command, title) => {
    const { shortcut } = commands.find(({ name }) => name === command) ?? {};

    return settingRow(title, "",
      element("span", { class: "field", text: shortcut || t("shortcuts.unset") }));
  };

  return [
    row("_execute_action", t("shortcuts.open")),
    row("toggle-colours", t("shortcuts.colours")),
    row("toggle-hidden", t("shortcuts.hidden")),
    row("move-now", t("shortcuts.move")),
    element("small", { class: "dim after", text: whereToChange(navigator.userAgent) })];
}
