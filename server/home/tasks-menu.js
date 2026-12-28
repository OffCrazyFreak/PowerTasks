import { signal } from "./parts.js";
import { TASKS } from "./tasks.js";
import { say } from "../words.js";

export const PLACEHOLDER = say("Search all tasks");

// The top of the extension's toolbar menu, which is also its side panel (extension/pages/popup.js).
export const menuTop = (button = "") => `<div class="menu-title"><b>PowerTasks</b>${button}<span class="switch on"><i></i></span></div>
<p class="menu-search"><span>${PLACEHOLDER}</span></p>
<div class="menu-tabs"><span class="open">${say("Today")}</span><span>${say("Lists")}</span><span>${say("Select")}</span></div>`;

export function menuRow(id) {
  const { title, list, rank } = TASKS[id];

  return `<li><i style="background:var(--${list})"></i><b>${title}</b>${rank === undefined ? "" : signal(rank)}<span>${say("today")}</span></li>`;
}
