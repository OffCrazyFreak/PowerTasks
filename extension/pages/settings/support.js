import { element } from "../../ui/dom.js";
import { settingRow } from "./setting-row.js";
import { t } from "../../shared/i18n/index.js";

export function supportRow() {
  const link = element("a", {
    class: "tonal", href: "https://ko-fi.com/jakovjakovac", target: "_blank", rel: "noreferrer", text: t("support.button"),
  });

  return settingRow(t("support.title"), "", link);
}
