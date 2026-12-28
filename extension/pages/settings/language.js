import { languageName, LOCALES, t } from "../../shared/i18n/index.js";
import { element } from "../../ui/dom.js";
import { settingRow } from "./setting-row.js";

export function languageRow({ settings }, actions) {
  const choices = [["auto", t("language.browser")], ...LOCALES.map((code) => [code, languageName(code)])];
  const select = element("select", {
    class: "field", "data-focus": "language", "aria-label": t("language.label"),
    onchange: (event) => actions.change({ language: event.target.value }),
  }, ...choices.map(([value, text]) => element("option", { value, text, selected: value === settings.language })));

  return settingRow(t("language.label"), "", select);
}
