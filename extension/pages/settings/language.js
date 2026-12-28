import { languageName, LOCALES, t } from "../../shared/i18n/index.js";
import { selectField } from "../../ui/select-field.js";
import { settingRow } from "./setting-row.js";

export function languageRow({ settings }, actions) {
  const options = [["auto", t("language.browser")], ...LOCALES.map((code) => [code, languageName(code)])].map(([value, label]) => ({ value, label }));
  const select = selectField({ id: "language", label: t("language.label"), value: settings.language, options, onPick: (language) => actions.change({ language }) });

  return settingRow(t("language.label"), "", select);
}
