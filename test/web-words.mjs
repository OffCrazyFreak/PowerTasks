// Every English string the website can say, so each language can be checked against one list.
import { readdirSync, readFileSync } from "node:fs";

import { FEATURES } from "../server/home.js";
import { IMAGE_ALT, SUMMARIES } from "../server/legal.js";

const SAID = /\bsay\(\s*"((?:[^"\\]|\\.)*)"/g;
// Passed to say() through a variable, so the scan below cannot see them.
const INDIRECT = [...FEATURES, ...Object.values(SUMMARIES), IMAGE_ALT, "Privacy policy", "Terms of use", "Removed from your browser", "today", "tomorrow", "done"];

export function webWords() {
  const files = readdirSync("server", { recursive: true }).filter((file) => file.endsWith(".js"));
  const literal = files.flatMap((file) => [...readFileSync(`server/${file}`, "utf8").matchAll(SAID)].map(([, text]) => JSON.parse(`"${text}"`)));

  return [...new Set([...literal, ...INDIRECT])];
}
