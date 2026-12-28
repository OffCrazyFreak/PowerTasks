// The website's other languages, keyed by the English words. bundle.py fills this from server/locales.
export const TRANSLATIONS = {};
export const WEB_LANGUAGES = {
  en: "English", de: "Deutsch", fr: "Français", es: "Español", "pt-BR": "Português (Brasil)", ja: "日本語", ru: "Русский", pl: "Polski",
  it: "Italiano", "zh-CN": "简体中文", "zh-TW": "繁體中文", nl: "Nederlands", tr: "Türkçe", id: "Bahasa Indonesia", ko: "한국어", hr: "Hrvatski",
};

// In the browser the page carries its own words; on the server speak() picks them.
const carried = globalThis.document?.getElementById("words");
let spoken = carried ? JSON.parse(carried.textContent) : {};
let code = globalThis.document?.documentElement?.lang || "en";

export function speak(language) {
  code = language;
  spoken = TRANSLATIONS[language]?.words ?? {};
}

export const speaking = () => code;
export const spokenWords = () => spoken;
export const say = (english, values = {}) => (spoken[english] ?? english).replace(/\{(\w+)\}/g, (whole, name) => values[name] ?? whole);
export const addressPrefix = (language) => (language === "en" ? "" : `/${language.toLowerCase()}`);
export const offered = () => Object.keys(WEB_LANGUAGES).filter((language) => language === "en" || TRANSLATIONS[language]);
