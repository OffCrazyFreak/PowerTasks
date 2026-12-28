import { browserWindow, windowSpots } from "../browser-window.js";
import { chipsAt, frame } from "../layout.js";
import { add, at, fade, pointer, popIn, press, signal, spotOf } from "../parts.js";
import { LEVELS } from "../tasks.js";
import { EASE } from "../timeline.js";
import { say } from "../../words.js";

// Google's Material outlines, one beside each field.
const ICONS = {
  notes: "M4 6h16M4 12h16M4 18h10",
  list: "M4 6h.01M4 12h.01M4 18h.01M9 6h11M9 12h11M9 18h11",
  date: "M5 5h14v15H5zM5 10h14M9 3v4M15 3v4",
  deadline: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8",
  colour: "M12 3a9 9 0 1 0 0 18c3 0 0-5 4-5h3c3 0 2-13-7-13M8 9h.01M13 7h.01M7 14h.01",
  priority: "M5 20v-4M10 20v-8M15 20V8M20 20V4",
};

const row = (icon, name, value = "") => `<p><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[icon]}"/></svg><span>${name}</span>${value}</p>`;

const form = () => `<h4><i></i>${say("New task")}</h4><label>${say("Title")}<b>${say("Book the campsite")}</b></label>
${row("notes", say("Notes"))}${row("list", say("List"), `<b>${say("Home")}</b>`)}${row("date", say("Date"), `<b>${say("Today")}</b>`)}${row("deadline", say("Deadline"))}${row("colour", say("Colour"), '<i class="dot"></i>')}${row("priority", say("Priority"), `<span class="levels">${LEVELS.map((level, rank) => signal(rank)).join("")}</span>`)}<em>${say("Add task")}</em>`;

const [RIGHT_CLICK, PICK, SUBMIT] = [900, 1500, 3000];

// Today's column in short: beside the page, or under it on a phone.
function todaySpots({ width, height, isPhone }, page) {
  const [x, y, wide] = isPhone ? [0, page.height + 40, width] : [width * 0.66, 84, width * 0.34];
  const chipHeight = isPhone ? 32 : 44;
  const row = (index) => ({ x, y: y + index * (chipHeight + 8), width: wide });

  return { chipHeight, x, wide, headTop: isPhone ? page.height + 12 : 4, spots: { essay: row(0), groceries: row(1), campsite: row(2) }, room: height };
}

export const addByRightClick = {
  name: say("Right-click"),
  title: say("Add a task from any page"),
  text: say("Right-click selected text to make it a task, then set its date, deadline and priority."),
  build(timeline, box) {
    const { half } = windowSpots(box);
    const today = todaySpots(box, half);
    const { node: page } = browserWindow(half);
    const picked = page.querySelector(".picked");
    const words = spotOf(picked);
    const head = add(`abs ${box.isPhone ? "big small" : "day today"}`, box.isPhone ? say("Today") : `${say("Thu")}<b>24</b>`);
    const chips = chipsAt(today.spots, today.chipHeight);
    const menu = add("abs menu", `<span>${say("Copy")}</span><span>${say("Print")}</span><span class="chosen"><i></i>${say("Add to Google Tasks")}</span>`);
    const card = add("abs form", form());
    const [menuX, menuY] = [words.x + words.width * 0.6, Math.min(words.y + 14, (box.isPhone ? box.height : half.height) - menu.offsetHeight - 4)];
    // On a phone the window is taller than the page behind it, so it keeps to the top.
    const [formX, formY] = [Math.max(8, half.width * 0.5 - card.offsetWidth / 2), Math.max(8, half.height * 0.52 - card.offsetHeight / 2)];
    const button = card.querySelector("em");

    popIn(timeline, page, 160, half.x, half.y, 380);
    if (!box.isPhone) head.style.width = `${today.wide}px`;
    popIn(timeline, head, 260, today.x, today.headTop);
    ["essay", "groceries"].forEach((id, index) => popIn(timeline, chips[id], 320 + index * 60, today.spots[id].x, today.spots[id].y));

    picked.firstChild.style.transform = "scaleX(0)";
    timeline.to(picked.firstChild, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], 480, 340, EASE.move);
    popIn(timeline, menu, RIGHT_CLICK + 40, menuX, menuY, 180);
    timeline.to(menu.querySelector("i"), [{ opacity: 0 }, { opacity: 1 }], PICK - 260, 80, "linear");
    fade(timeline, menu, PICK + 80, 1, 0, 120);
    popIn(timeline, card, PICK + 140, formX, formY, 320);
    press(timeline, button, SUBMIT);
    pointer(timeline, [
      [RIGHT_CLICK, menuX - 2, menuY - 2],
      [PICK, menuX + 70, menuY + menu.offsetHeight - 22],
      [SUBMIT, formX + button.offsetLeft + button.offsetWidth * 0.6, formY + button.offsetTop + 18],
    ]);

    // The form folds into the task it made, which drops into today.
    const from = { x: formX, y: formY + 30, width: card.offsetWidth };
    const to = today.spots.campsite;

    timeline.to(card, [{ opacity: 1, transform: at(formX, formY) }, { opacity: 0, transform: at(formX, formY, " scale(.9)") }], SUBMIT + 140, 180, EASE.in);
    chips.campsite.style.opacity = 0;
    chips.campsite.style.zIndex = 25;
    fade(timeline, chips.campsite, SUBMIT + 160, 0, 1, 120);
    timeline.to(chips.campsite, [frame(from, today.chipHeight), frame(to, today.chipHeight)], SUBMIT + 200, 640, EASE.move);
  },
};
