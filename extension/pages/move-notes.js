import { sinceLabel, dayKey } from "../shared/dates.js";
import { ask } from "../shared/messages.js";
import { element } from "../ui/dom.js";
import { dateLocale, t } from "../shared/i18n/index.js";

function taskList(tasks) {
  const today = dayKey(new Date());

  return element("ol", {}, ...tasks.map(({ title, from }) =>
    element("li", {}, element("b", { text: title }), element("span", { text: sinceLabel(from, today) }))));
}

function note(text, buttons, list, kind = "") {
  return element("div", { class: `note ${kind}`, role: "status" }, element("p", { text }),
    ...buttons.map(([key, onclick]) => element("button", { type: "button", class: key === "common.moveToToday" ? "tonal" : "text", text: t(key), "data-focus": key, onclick })),
    list);
}

// The toolbar menu's part about unfinished tasks: preview, move, Undo and what stayed.
export function createMoveNotes({ draw, actions }) {
  let state = null;
  let failure = "";
  let opened = "";
  let isBusy = false;
  let loads = 0;

  async function load() {
    loads += 1;

    const mine = loads;
    const [next, problem] = await ask("readMoveState").then((read) => [read, read.moveError], (error) => [state, error.message]);

    // A slower, older answer must not replace a newer one.
    if (mine !== loads) return;
    state = next;
    failure = problem;
    draw();
  }

  async function run(type) {
    isBusy = true;
    opened = "";
    draw();
    await actions.run(type);
    isBusy = false;
    await load();
  }

  const toggle = (name) => () => {
    opened = opened === name ? "" : name;
    draw();
  };

  // True when everything that would move is in the list shown, so its own button is enough.
  const isAllListed = (listed) => Boolean(state?.preview?.moves.length) && state.preview.moves.every(({ webId }) => listed.has(webId));

  function render({ listed = new Set() } = {}) {
    if (isBusy) return [note(t("common.working"), [])];

    const { lastMove, preview } = state ?? {};
    const notes = [];

    if (failure) notes.push(note(failure, [["common.dismiss", () => run("dismissMoveError")]], null, "warning"));
    if (lastMove) {
      const time = new Date(lastMove.at).toLocaleTimeString(dateLocale(), { hour: "2-digit", minute: "2-digit" });

      notes.push(note(t("move.moved", { count: lastMove.moves.length, time }), [["common.undo", () => run("undoMove")]]));
    }
    // Left out only when the list above shows all of it; hidden lists move too.
    if (preview?.moves.length && !isAllListed(listed)) {
      const isOpen = opened === "moves";

      notes.push(note(t("move.unfinished", { count: preview.moves.length }),
        isOpen ? [["common.moveToToday", () => run("moveNow")], ["common.close", toggle("moves")]] : [["move.review", toggle("moves")]],
        isOpen && taskList(preview.moves)));
    }
    if (preview?.older.length) {
      const isOpen = opened === "older";

      notes.push(note(t(preview.hasMoreOlder ? "move.olderMore" : "move.older", { count: preview.older.length, days: preview.maxAge }),
        [[isOpen ? "common.close" : "move.review", toggle("older")]], isOpen && taskList(preview.older)));
    }

    return notes;
  }

  return { load, render, isAllListed };
}
