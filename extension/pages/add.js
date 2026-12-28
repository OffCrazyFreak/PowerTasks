import { askToSendLink } from "../shared/data-consent.js";
import { ask } from "../shared/messages.js";
import { addUiStyles } from "../ui/styles.js";
import { createTaskFields } from "./add-fields.js";
import { applyPage } from "../shared/i18n/apply-page.js";
import { setLocale, t } from "../shared/i18n/index.js";

const form = document.getElementById("add");
const { title, notes, link } = form.elements;
const problem = form.querySelector(".problem");
let draft = {};
let readPicks;

function fail(message) {
  problem.textContent = message;
  problem.hidden = false;
}

async function fill() {
  const key = new URLSearchParams(location.search).get("draft");
  const [saved, { lists, isConnected, settings }] = await Promise.all([key ? chrome.storage.session.get(key) : {}, ask("readOverview")]);

  setLocale(settings.language);
  applyPage(document);

  draft = saved[key] ?? {};
  // Read once, so selected text does not pile up in the session.
  if (key) await chrome.storage.session.remove(key);
  title.value = draft.title ?? "";
  notes.value = draft.notes ?? "";
  link.closest("label").hidden = !draft.link;
  readPicks = createTaskFields(form, { lists, settings });
  if (!isConnected) return fail(t("add.connectFirst"));
  form.querySelector("fieldset").disabled = false;
  title.focus();
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const button = form.querySelector('button[type="submit"]');
  // Firefox asks only straight from the click, before anything is awaited.
  const mayLink = draft.link && link.checked ? askToSendLink() : Promise.resolve(false);

  button.disabled = true;
  try {
    const withLink = (await mayLink) ? [notes.value, draft.link].filter(Boolean).join("\n\n") : notes.value;

    // Google keeps 8192 characters, and cutting would break the link at the end.
    if (withLink.length > 8192) throw new Error(t("add.tooLong"));

    const { warning } = await ask("createTask", { title: title.value, notes: withLink, ...readPicks() });

    // The button stays off: the task is there already.
    if (warning) return fail(warning);
    window.close();
  } catch (error) {
    fail(error.message);
    button.disabled = false;
  }
});

addUiStyles();
fill().catch((error) => fail(error.message));
