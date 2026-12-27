import { ask } from "../shared/messages.js";
import { chipText } from "./page-chips.js";

const BLOCK = "block";

function matchByTitle(chips) {
  return ask("matchChips", { chips, language: document.documentElement.lang });
}

// New chips get one fresh read of Google Tasks, then a match by title, before they count as lost.
export function createUnknownChips({ onSettled }) {
  const seen = new Map();
  const settled = new Map();
  const byTitle = new Map();
  let waiting = [];
  let isBusy = false;
  let timer = 0;

  // Only the asked chips change, so a match for other chips survives.
  function apply(chips, found) {
    for (const { key } of chips) {
      if (found[key]) byTitle.set(key, found[key]);
      else byTitle.delete(key);
    }
  }

  function forget({ key }) {
    byTitle.delete(key);
    settled.delete(key);
    seen.delete(key);
  }

  async function match(batch) {
    if (!batch.length) return [];
    const chips = batch.map(({ key, text }) => ({ key, text }));
    const found = await matchByTitle(chips);

    const current = batch.filter((chip) => {
      if (seen.get(chip.key) !== chip) return false;
      if (chip.text === chipText(chip)) return true;
      forget(chip);
      return false;
    });
    apply(current, found);
    return current;
  }

  async function readAndMatch(batch) {
    // The saved tasks answer at once; the fresh read below corrects them.
    const provisional = await match(batch);
    onSettled();

    const wait = await ask("refresh");
    if (wait > 0) return wait;

    const current = await match(provisional.filter(chip => seen.get(chip.key) === chip));
    for (const { key, text } of current) {
      // Drop the DOM element once the lookup has finished.
      const label = { key, text };
      seen.set(key, label);
      settled.set(key, label);
    }
    onSettled();

    return 0;
  }

  async function settle() {
    if (isBusy || timer || !waiting.length) return;
    isBusy = true;

    const batch = waiting;
    let wait = 0;
    waiting = [];

    try {
      wait = await readAndMatch(batch);
      if (wait > 0) waiting.unshift(...batch.filter(chip => seen.get(chip.key) === chip));
    } catch {
      // Offline or signed out: the popup shows why, and a later look retries these.
      for (const chip of batch) {
        const { key, text } = chip;
        if (seen.get(key) !== chip) continue;
        seen.delete(key);
        if (byTitle.has(key) && text === chipText(chip)) settled.set(key, { key, text });
        else forget(chip);
      }
    }
    isBusy = false;

    if (wait <= 0) return settle();
    timer = setTimeout(() => {
      timer = 0;
      settle();
    }, wait);
  }

  return {
    byTitle,
    invalidate(chips, labels) {
      chips.forEach(({ key }, index) => {
        const current = seen.get(key) ?? settled.get(key);
        if (current && current.text !== labels[index]) forget(current);
      });
    },
    add(unmatched) {
      const fresh = unmatched.filter(({ key }) => !seen.has(key)).map(chip => ({ ...chip, text: chipText(chip) }));

      for (const chip of fresh) seen.set(chip.key, chip);
      waiting.push(...fresh);
      settle();
    },
    // Newly read tasks may match, or no longer match, a chip that only its title can identify.
    async rematch() {
      if (!settled.size) return;

      const chips = [...settled.values()];
      const found = await matchByTitle(chips).catch(() => null);

      if (!found) return;

      const isSame = chips.every(({ key }) => JSON.stringify(byTitle.get(key)) === JSON.stringify(found[key]));

      if (isSame) return;
      apply(chips.filter(chip => settled.get(chip.key) === chip), found);
      onSettled();
    },
    // Timed blocks share their prefix with other things, so they never count as lost.
    lostAmong: (unmatched) => unmatched.filter(({ key, kind }) => kind !== BLOCK && settled.has(key)),
  };
}
