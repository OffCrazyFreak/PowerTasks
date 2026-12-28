// One catalogue per language, loaded together so t() can answer at once and the picker can override the browser.
import en from "./en.js";

const CATALOGUES = { en };

export const LOCALES = Object.keys(CATALOGUES);

let current = "en";

export function resolveLocale(preference, uiLanguages, available = LOCALES) {
  if (available.includes(preference)) return preference;

  for (const language of uiLanguages) {
    const found = closest(language, available);

    if (found) return found;
  }

  return "en";
}

function closest(language, available) {
  const [primary, ...rest] = String(language).replaceAll("_", "-").split("-");
  const name = primary.toLowerCase();
  // Chinese is split by script, which the region usually stands for.
  const isTraditional = name === "zh" && rest.some((part) => ["hant", "tw", "hk", "mo"].includes(part.toLowerCase()));
  const wanted = name === "zh" ? [isTraditional ? "zh-TW" : "zh-CN"] : name === "pt" ? ["pt-BR"] : [[name, ...rest].join("-"), name];

  return wanted.find((code) => available.includes(code));
}

function uiLanguages() {
  const browser = globalThis.chrome?.i18n?.getUILanguage?.();

  return [browser, ...(globalThis.navigator?.languages ?? [])].filter(Boolean);
}

export function setLocale(preference) {
  current = resolveLocale(preference, uiLanguages());
}

export const locale = () => current;

// Plain "en" would date things the American way.
export const dateLocale = () => (current === "en" ? "en-GB" : current);

export const languageName = (code) => CATALOGUES[code]["language.name"];

function templateFor(key, { count }) {
  const found = CATALOGUES[current]?.[key] ?? CATALOGUES.en[key];

  if (typeof found !== "object") return found ?? key;

  return found[new Intl.PluralRules(current).select(count)] ?? found.other;
}

export function t(key, values = {}) {
  return templateFor(key, values).replace(/\{(\w+)\}/g, (whole, name) => values[name] ?? whole);
}

// For a sentence with a link in it: the text around each {name} and the node that stands there.
export function tNodes(key, nodes, values = {}) {
  return templateFor(key, values).split(/\{(\w+)\}/).map((part, index) => (index % 2 ? nodes[part] ?? values[part] : part)).filter((part) => part !== "");
}
