import { locale } from "./i18n/index.js";

// The website has one address per language, with English at the root.
export function siteUrl(path) {
  const language = locale();

  return `https://powertasks.app${language === "en" ? "" : `/${language.toLowerCase()}`}${path}`;
}
