import { isColour } from "./colours.js";
import { isPriority } from "./priority.js";
import { CHOICES, DEFAULTS, isNumberFor, isRecord, normaliseSettings, NUMBERS } from "./settings.js";
import { t } from "./i18n/index.js";

const APP = "gcal-powertasks";
const VERSION = 1;
// What the first export format held. Anything added since may be left out of an older file.
const FIRST = ["enabled", "fadeFinished", "deadlineWarning", "singleTaskColours", "style", "lists", "taskColours"];

// The language stays on its computer, and a file must not fail on one this version lacks.
export function exportSettings({ language, ...settings }) {
  return JSON.stringify({ app: APP, version: VERSION, settings }, null, 2);
}

function readJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(t("error.notSettings"));
  }
}

function isValidField(field, value) {
  if (field in CHOICES) return CHOICES[field].includes(value);
  if (field in NUMBERS) return isNumberFor(field, value);
  if (field === "taskColours") return isRecord(value) && Object.values(value).every(isColour);
  if (field === "priorities") return isRecord(value) && Object.values(value).every(isPriority);
  if (field !== "lists") return typeof value === "boolean";

  return isRecord(value) && Object.values(value).every((list) => isColour(list?.colour) && typeof list.shown === "boolean");
}

// What a file would switch on that moves or deletes tasks, for asking first.
export function importRisks(current, next) {
  const startsMoving = next.autoMove && !current.autoMove;

  return [
    startsMoving && t("backup.riskMoving"),
    next.repeating === "series" && (startsMoving || current.repeating !== "series")
      && t("backup.riskRestart"),
  ].filter(Boolean);
}

export function importSettings(text) {
  const file = readJson(text);

  if (file?.app !== APP || !isRecord(file.settings)) {
    throw new Error(t("error.notSettings"));
  }
  if (file.version !== VERSION) throw new Error(t("error.otherVersion"));

  const isLeftOut = (field) => !FIRST.includes(field) && file.settings[field] === undefined;
  const broken = Object.keys(DEFAULTS).filter((field) => field !== "language" && !isLeftOut(field) && !isValidField(field, file.settings[field]));

  if (broken.length) throw new Error(t("error.unreadable", { fields: broken.join(", ") }));

  return normaliseSettings(file.settings);
}
