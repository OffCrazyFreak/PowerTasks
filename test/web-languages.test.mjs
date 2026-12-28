import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { before, test } from "node:test";
import { pathToFileURL } from "node:url";

import { LOCALES, setLocale } from "../extension/shared/i18n/index.js";
import { siteUrl } from "../extension/shared/site.js";
import { WEB_LANGUAGES } from "../server/words.js";
import { webWords } from "./web-words.mjs";

const PATHS = ["/", "/privacy-policy", "/terms-of-use", "/uninstalled"];
const LANGUAGES = Object.keys(WEB_LANGUAGES).filter((language) => language !== "en");
const read = (language) => JSON.parse(readFileSync(`server/locales/${language}.json`, "utf8"));
const holes = (text) => (text.match(/\{\w+\}/g) ?? []).sort();
const shape = (html) => html.match(/<\/?[a-z0-9]+|href="[^"]*"/g);
let get;

before(async () => {
  const folder = mkdtempSync(join(tmpdir(), "web-"));
  const output = join(folder, "worker.mjs");

  execFileSync("python3", ["-I", "server/bundle.py", "A Name", "a@example.com", output]);
  const { default: worker } = await import(pathToFileURL(output));

  get = (path) => worker.fetch(new Request(`https://powertasks.app${path}`), {});
  rmSync(folder, { recursive: true });
});

test("the website speaks the languages the extension speaks", () => {
  assert.deepEqual(Object.keys(WEB_LANGUAGES).sort(), [...LOCALES].sort());
});

test("every language has every word, with its placeholders", () => {
  const words = webWords();

  for (const language of LANGUAGES) {
    const translated = read(language).words;

    assert.deepEqual(Object.keys(translated).sort(), [...words].sort(), language);
    for (const word of words) assert.deepEqual(holes(translated[word]), holes(word), `${language}: ${word}`);
  }
});

test("a translated legal page keeps every heading, list item and link", async () => {
  const english = { terms: "/terms-of-use", privacy: "/privacy-policy", uninstalled: "/uninstalled" };

  for (const [name, path] of Object.entries(english)) {
    const source = (await (await get(path)).text()).match(/<\/h1>[\s\S]*<h2>Contact/)[0];
    const expected = shape(source.replace(/^[\s\S]*?<\/p>\n/, "").replace(/<h2>Contact$/, "").trim());

    for (const language of LANGUAGES) assert.deepEqual(shape(read(language)[name].trim()), expected, `${language}: ${name}`);
  }
});

test("the word the search animation types is in a task name", () => {
  for (const language of LANGUAGES) {
    const { words } = read(language);

    assert.ok(words["Plan sprint"].toLowerCase().includes(words.plan.toLowerCase()), language);
  }
});

test("every page has its own address in every language", async () => {
  for (const language of LANGUAGES) {
    for (const path of PATHS) {
      const response = await get(`/${language.toLowerCase()}${path}`);
      const page = await response.text();

      assert.equal(response.status, 200, `${language}${path}`);
      assert.match(page, new RegExp(`<html lang="${language}">`));
      assert.ok(page.includes(`<link rel="canonical" href="https://powertasks.app/${language.toLowerCase()}${path}">`));
      assert.ok(page.includes(`<link rel="alternate" hreflang="x-default" href="https://powertasks.app${path}">`));
    }
  }
});

test("a translated legal page says which version counts and keeps its links in its language", async () => {
  const terms = await (await get("/hr/terms-of-use")).text();
  const counts = read("hr").words["This is a translation. If it differs from the English version, the English version counts."];

  assert.ok(terms.includes(`<a href="/terms-of-use" hreflang="en">${counts}</a>`));
  assert.match(terms, /<a href="\/hr\/privacy-policy">/);
  assert.match(terms, /a@example\.com/);
});

test("an address without its closing slash moves, and the sitemap lists every language", async () => {
  const moved = await get("/de");
  const sitemap = await (await get("/sitemap.xml")).text();

  assert.equal(moved.status, 301);
  assert.equal(moved.headers.get("Location"), "https://powertasks.app/de/");
  assert.ok(sitemap.includes("<loc>https://powertasks.app/zh-tw/terms-of-use</loc>"));
  assert.ok(!sitemap.includes("uninstalled"));
});

test("the extension links to the website in its own language", () => {
  setLocale("pt-BR");
  assert.equal(siteUrl("/uninstalled"), "https://powertasks.app/pt-br/uninstalled");
  setLocale("en");
  assert.equal(siteUrl("/uninstalled"), "https://powertasks.app/uninstalled");
});
