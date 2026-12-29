import { CHOICES } from "../../shared/settings.js";
import { element } from "../../ui/dom.js";
import { diagnosticsRow } from "./backup.js";
import { clientSection } from "./client.js";
import { languageRow } from "./language.js";
import { reviewRow } from "./review.js";
import { choiceRow, toggleRow } from "./setting-row.js";
import { supportRow } from "./support.js";
import { t } from "../../shared/i18n/index.js";

export function moreSection(overview, actions, { shortcuts, client }) {
  const toggle = (...row) => toggleRow(overview, actions, ...row);

  return [
    element("h3", { text: t("language.label") }),
    languageRow(overview, actions),
    element("h3", { text: t("more.toolbar") }),
    choiceRow(overview, actions, "startTab", t("more.startTab"), t("more.startTabHint"), CHOICES.startTab, { today: t("popup.tab.today"), lists: t("popup.tab.lists") }),
    toggle("panelButton", t("more.panel"), t("more.panelHint")),
    toggle("quickAdd", t("more.quickAdd"), t("more.quickAddHint")),
    element("h3", { text: t("more.calendar") }),
    toggle("keepEventEnd", t("more.keepEnd"), t("more.keepEndHint")),
    toggle("showWarnings", t("more.warnings"), t("more.warningsHint")),
    element("h3", { text: t("more.shortcuts") }),
    ...shortcuts,
    element("h3", { text: t("more.help") }),
    diagnosticsRow(),
    reviewRow(),
    supportRow(),
    clientSection({ client }, actions),
  ];
}
