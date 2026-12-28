import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

import { LOCALES } from "../extension/shared/i18n/index.js";

const load = async (code) => (await import(`../extension/shared/i18n/${code}.js`)).default;
const english = await load("en");
const messages = (folder) => JSON.parse(readFileSync(new URL(`../extension/_locales/${folder}/messages.json`, import.meta.url), "utf8"));
const forms = (value) => (typeof value === "object" ? Object.values(value) : [value]);
const placeholders = (value) => [...new Set(forms(value).flatMap((form) => form.match(/\{\w+\}/g) ?? []))].sort();

test("every language has a catalogue and browser messages", () => {
  const files = readdirSync(new URL("../extension/shared/i18n/", import.meta.url)).filter((file) => !["index.js", "apply-page.js"].includes(file));

  assert.deepEqual(files.map((file) => file.replace(".js", "")).sort(), [...LOCALES].sort());
  assert.deepEqual(readdirSync(new URL("../extension/_locales/", import.meta.url)).sort(), LOCALES.map((code) => code.replace("-", "_")).sort());
});

for (const code of LOCALES) {
  test(`${code} matches English`, async () => {
    const catalogue = await load(code);
    const rules = new Intl.PluralRules(code);
    // The forms whole numbers up to a few hundred can reach, which every plural text must carry.
    const needed = new Set(Array.from({ length: 200 }, (_, count) => rules.select(count)));
    const categories = rules.resolvedOptions().pluralCategories;

    assert.deepEqual(Object.keys(catalogue), Object.keys(english));
    for (const [key, value] of Object.entries(catalogue)) {
      // Every plural form on its own, so none can lose a placeholder behind the others.
      for (const form of forms(value)) assert.deepEqual(placeholders(form), placeholders(english[key]), key);
      for (const form of forms(value)) assert.ok(form.trim() && !/[\u2013\u2014]/.test(form), key);
      if (typeof english[key] === "object") assert.equal(typeof value, "object", key);
      // A language may pick other categories than "other" only when it has them.
      if (typeof value === "object") assert.ok([...needed, "other"].every((form) => form in value) && Object.keys(value).every((form) => categories.includes(form)), key);
      // These end up inside a CSS string on Calendar.
      if (key.startsWith("chip.") || key === "task.since") assert.doesNotMatch(forms(value).join(""), /["\\]/, key);
    }
  });

  test(`${code} browser messages fit the stores`, () => {
    const mine = messages(code.replace("-", "_"));

    assert.deepEqual(Object.keys(mine), Object.keys(messages("en")));
    assert.ok(mine.extDescription.message.length <= 132, mine.extDescription.message);
  });
}
