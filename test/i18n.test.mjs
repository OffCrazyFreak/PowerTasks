import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import en from "../extension/shared/i18n/en.js";
import { resolveLocale, setLocale, t, tNodes } from "../extension/shared/i18n/index.js";

const ALL = ["en", "de", "es", "pt-BR", "zh-CN", "zh-TW", "hr"];

test("a browser language we lack falls back to the closest one", () => {
  const cases = [
    ["pt-PT", "pt-BR"], ["zh-HK", "zh-TW"], ["zh-Hant", "zh-TW"], ["zh-SG", "zh-CN"], ["es-419", "es"], ["de_AT", "de"], ["sv", "en"],
  ];

  for (const [given, expected] of cases) assert.equal(resolveLocale("auto", [given], ALL), expected, given);
  assert.equal(resolveLocale("auto", ["sv", "de-AT"], ALL), "de");
  // A named script counts before the region.
  assert.equal(resolveLocale("auto", ["zh-Hans-HK"], ALL), "zh-CN");
  assert.equal(resolveLocale("hr", ["de"], ALL), "hr");
  assert.equal(resolveLocale("xx", ["de"], ALL), "de");
});

test("counts pick their plural form and placeholders are filled", () => {
  setLocale("en");
  assert.equal(t("summary.lists", { count: 1 }), "1 list");
  assert.equal(t("summary.lists", { count: 3 }), "3 lists");
  assert.equal(t("task.since", { day: "Tue" }), "since Tue");
  assert.deepEqual(tNodes("terms.accept", { terms: 1, privacy: 2 }), ["By continuing you accept the ", 1, " and ", 2, "."]);
});

const folder = new URL("../extension/", import.meta.url);
const sources = readdirSync(folder, { recursive: true })
  .filter((file) => /\.(js|html)$/.test(file) && !file.startsWith("shared/i18n/"))
  .map((file) => readFileSync(new URL(file, folder), "utf8"))
  .join("\n");
const prefixes = [...new Set(Object.keys(en).map((key) => key.split(".")[0]))];
const quoted = [...sources.matchAll(new RegExp(`"((?:${prefixes.join("|")})\\.[A-Za-z][A-Za-z.]*)"`, "g"))].map((match) => match[1]).filter((key) => !/\.(js|css|html)$/.test(key));
// Keys put together while running, such as t(`popup.tab.${name}`).
const built = [...sources.matchAll(/`([a-z]+\.(?:[A-Za-z]+\.)*)\$\{/g)].map((match) => match[1]).filter((start) => prefixes.includes(start.split(".")[0]));
built.push(...[...sources.matchAll(/labels\("([a-z.A-Z]+)"/g)].map((match) => `${match[1]}.`));

test("every key the extension asks for exists in English", () => {
  assert.deepEqual(quoted.filter((key) => !(key in en)), []);
});

test("every English key is used", () => {
  const isUsed = (key) => key === "language.name" || quoted.includes(key) || built.some((start) => key.startsWith(start));

  assert.deepEqual(Object.keys(en).filter((key) => !isUsed(key)), []);
});
