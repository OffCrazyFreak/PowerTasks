import { addPageStyles } from "../content/page-styles.js";
import { createNameTooltip } from "../content/name-tooltip.js";
import { ask } from "../shared/messages.js";
import { redraw } from "../ui/controls.js";
import { createActions } from "./actions.js";
import { latestOnly } from "./latest.js";
import { backupSection } from "./settings/backup.js";
import { deadlinesPreview, deadlinesSection } from "./settings/deadlines.js";
import { hidingPreview, hidingSection } from "./settings/hiding.js";
import { closeListMenu, listsSection } from "./settings/lists.js";
import { lookPreview, lookSection } from "./settings/look.js";
import { moreSection } from "./settings/more.js";
import { movingPreview, movingSection } from "./settings/moving.js";
import { scrollPreview } from "./settings/preview.js";
import { progressSection } from "./settings/progress.js";
import { shortcutsSection } from "./settings/shortcuts.js";
import { applyPage } from "../shared/i18n/apply-page.js";
import { setLocale, t } from "../shared/i18n/index.js";

const message = document.getElementById("message");
const actions = createActions({
  draw,
  showError: (text) => {
    message.textContent = text;
    message.hidden = !text;
  },
});
let settings = null;

function fill(id, rows, demo) {
  const section = document.getElementById(id);

  redraw(section.querySelector(".options"), ...rows);
  if (demo) redraw(section.querySelector(".demo"), demo);
}

// The sidebar says how things stand without opening each part.
function summaries({ settings: chosen, lists, isConnected }) {
  const hidden = [chosen.hideDone, chosen.hidePast].filter(Boolean).length;

  return {
    lists: isConnected ? t("summary.lists", { count: lists.length }) : t("summary.notConnected"),
    look: chosen.enabled ? t(`look.style.${chosen.style}`) : t("summary.off"),
    deadlines: chosen.deadlineWarning ? t("summary.flagged") : t("summary.off"),
    hiding: hidden ? t("summary.on", { count: hidden }) : t("summary.off"),
    moving: chosen.autoMove ? t("summary.daily") : t("summary.byHand"),
    progress: chosen.showProgress ? t("summary.counting") : t("summary.off"),
    sync: chosen.syncDrive ? t("summary.syncing") : t("summary.browserOnly"),
  };
}

function revealCurrentLink() {
  const link = document.querySelector("nav a[aria-current]");
  const nav = link.parentElement;
  const bounds = nav.getBoundingClientRect();
  const item = link.getBoundingClientRect();

  if (item.left < bounds.left) nav.scrollLeft += item.left - bounds.left;
  if (item.right > bounds.right) nav.scrollLeft += item.right - bounds.right;
}

function showCurrent() {
  const wanted = location.hash.slice(1);
  const current = document.getElementById(wanted)?.tagName === "SECTION" ? wanted : "lists";

  for (const section of document.querySelectorAll("section")) section.hidden = section.id !== current;
  for (const link of document.querySelectorAll("nav a")) {
    if (link.getAttribute("href") === `#${current}`) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  revealCurrentLink();
  if (settings) scrollPreview(settings);
}

async function read() {
  return Promise.all([ask("readOverview"), chrome.commands.getAll(), ask("describeClient")]);
}

function show([overview, commands, client]) {
  settings = overview.settings;
  setLocale(settings.language);
  applyPage(document);
  const shortcuts = shortcutsSection(commands);
  fill("lists", listsSection(overview, actions));
  fill("look", lookSection(overview, actions), lookPreview(overview));
  fill("deadlines", deadlinesSection(overview, actions), deadlinesPreview(overview));
  fill("hiding", hidingSection(overview, actions), hidingPreview(overview));
  fill("moving", movingSection(overview, actions), movingPreview(overview));
  fill("progress", progressSection(overview, actions));
  fill("sync", backupSection(overview, actions));
  fill("more", moreSection(overview, actions, { shortcuts, client }));
  for (const [id, text] of Object.entries(summaries(overview))) document.querySelector(`nav a[href="#${id}"] small`).textContent = text;
  scrollPreview(settings);
}

// A function declaration, because createActions takes it before this line runs.
function draw() {
  return redrawLatest();
}

const redrawLatest = latestOnly(read, show);

// The previews use the styles Calendar gets, tooltip and colour menu included.
addPageStyles();
createNameTooltip({ isWanted: () => Boolean(settings?.nameTooltip) });
window.addEventListener("hashchange", () => {
  closeListMenu();
  showCurrent();
  // The part was hidden when the browser looked for it, so the top is set here.
  window.scrollTo(0, 0);
});
document.addEventListener("keydown", (event) => {
  const closed = event.key === "Escape" && closeListMenu();

  if (!closed) return;
  document.querySelector(`[data-focus="colour-${CSS.escape(closed)}"]`)?.focus();
  draw();
});
// A click on another control redraws by itself where it needs to.
document.addEventListener("click", (event) => {
  if (event.target.closest(".powertasks-menu, .dot")) return;
  if (closeListMenu() && !event.target.closest("button, input, summary, a")) draw();
});
showCurrent();
window.addEventListener("resize", revealCurrentLink);
// The previews read the theme's colours when drawn.
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", draw);
draw();
