import { CHROME, EDGE, FIREFOX, FIREFOX_IS_LIVE } from "./stores.js";
import { addressPrefix, say, speaking } from "../words.js";

// The versions named in extension/manifest.json.
const OLDEST = { chrome: 140, firefox: 142 };
const BROWSERS = ["Chrome", "Edge", "Brave", "Opera", "Vivaldi", ...(FIREFOX_IS_LIVE ? ["Firefox", "Zen"] : [])];
// British English, so the English list has no comma before "and".
const RUNS_IN = new Intl.ListFormat(speaking() === "en" ? "en-GB" : speaking()).format(BROWSERS);

const installs = (browser) => say("Opens the Chrome Web Store, which {browser} installs from.", { browser });

const LOOKS = {
  chrome: { text: say("Add to Chrome"), href: CHROME },
  brave: { text: say("Add to Brave"), href: CHROME, note: installs("Brave") },
  opera: { text: say("Add to Opera"), href: CHROME, note: installs("Opera") },
  edge: { text: say("Add to Edge"), href: EDGE },
  firefox: FIREFOX_IS_LIVE
    ? { text: say("Add to Firefox"), href: FIREFOX }
    : { text: say("Firefox version in review"), note: say("Mozilla is checking it. Until then it runs in {browsers}.", { browsers: RUNS_IN }) },
  safari: { text: say("Not available for Safari"), note: say("It runs in {browsers} on a computer.", { browsers: RUNS_IN }) },
  mobile: { text: say("Send to my computer"), isShare: true, note: say("PowerTasks runs in desktop browsers. Send yourself the link.") },
  unknown: { text: say("Get it for Chrome"), href: CHROME, note: say("Using another browser? Pick it below.") },
};

// Vivaldi names itself Chrome and Zen names itself Firefox, so they get those buttons.
export function detectBrowser(agent, { touchPoints = 0, isBrave = false } = {}) {
  const isTabletAsMac = agent.includes("Macintosh") && touchPoints > 1;

  if (isTabletAsMac || /Android|iPhone|iPad|iPod|Mobile|CriOS|FxiOS|EdgiOS/.test(agent)) return { id: "mobile" };

  const firefox = agent.match(/Firefox\/(\d+)/);

  if (firefox) return { id: "firefox", isOld: Number(firefox[1]) < OLDEST.firefox };

  const chrome = agent.match(/Chrome\/(\d+)/);

  if (chrome && !agent.includes("SamsungBrowser")) {
    const id = agent.includes("Edg/") ? "edge" : agent.includes("OPR/") ? "opera" : isBrave ? "brave" : "chrome";

    return { id, isOld: Number(chrome[1]) < OLDEST.chrome };
  }

  return { id: /Version\/[\d.]+.*Safari\//.test(agent) ? "safari" : "unknown" };
}

export function buttonFor({ id, isOld }) {
  const look = LOOKS[id];

  if (!isOld || !look.href) return look;

  return { ...look, note: id === "firefox" ? say("Update Firefox first: PowerTasks needs version {version} or newer.", { version: OLDEST.firefox }) : say("Update your browser first. This version is too old for PowerTasks.") };
}

// Any other visitor keeps the puzzle piece.
export function logoFor({ id }) {
  return ["chrome", "brave", "opera", "edge", "firefox"].includes(id) ? `/logos/${id}.svg` : null;
}

async function sendLink(note) {
  const url = ["https://powertasks.app", addressPrefix(speaking()), "/"].join("");

  try {
    if (navigator.share) return await navigator.share({ title: "PowerTasks", url });

    await navigator.clipboard.writeText(url);
    note.textContent = say("Link copied. Open it on your computer.");
  } catch (error) {
    if (error.name !== "AbortError") note.textContent = say("Open powertasks.app on your computer.");
  }
}

export function setUpStoreButton() {
  const [link, share, note] = ["get", "share", "note"].map((id) => document.getElementById(id));
  const found = detectBrowser(navigator.userAgent, { touchPoints: navigator.maxTouchPoints, isBrave: Boolean(navigator.brave) });
  const { text, href, isShare, note: words = "" } = buttonFor(found);
  const logo = logoFor(found);

  link.querySelector("span").textContent = text;
  if (logo) link.querySelector("svg").replaceWith(Object.assign(document.createElement("img"), { src: logo, alt: "", width: 28, height: 28 }));
  note.textContent = words;
  link.hidden = Boolean(isShare);
  share.hidden = !isShare;
  if (href) link.href = href;
  else link.removeAttribute("href");
  share.addEventListener("click", () => sendLink(note));
}
