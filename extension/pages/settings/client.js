import { element } from "../../ui/dom.js";
import { settingRow } from "./setting-row.js";
import { t } from "../../shared/i18n/index.js";

// Kept here, because a background change redraws the page while someone is typing.
const typed = {};
let isOpen;

function field(name, label, value, type, placeholder) {
  return element("input", {
    type, class: "field wide", value: typed[name] ?? value, placeholder, "data-focus": name, "aria-label": label,
    autocomplete: "off", spellcheck: "false",
    oninput: (event) => { typed[name] = event.target.value; },
  });
}

function useHint({ hasServer }) {
  const hint = t("client.afterSwitch");

  return hasServer ? t("client.saveEmpty", { hint }) : hint;
}

export function clientSection({ client }, actions) {
  const save = element("button", {
    type: "button", class: "tonal", "data-focus": "saveClient", text: t("client.save"),
    onclick: () => actions.run("saveClient", { clientId: typed.clientId ?? client.clientId, clientSecret: typed.clientSecret }),
  });
  const copy = element("button", {
    type: "button", class: "text", text: t("common.copy"),
    onclick: async (event) => {
      await navigator.clipboard.writeText(client.redirectUri);
      event.target.textContent = t("common.copied");
    },
  });

  return element("details", { open: isOpen ?? (!client.hasSecret && !client.hasServer), ontoggle: (event) => { isOpen = event.target.open; } },
    element("summary", { text: client.hasServer ? t("client.advanced") : t("client.setUp") }),
    element("p", { text: client.hasServer ? t("client.optional") : t("client.required") }),
    element("p", { text: t("client.changes") }),
    settingRow(t("client.redirect"), t("client.redirectHint", { address: client.redirectUri }), copy),
    settingRow(t("client.id"), t("client.idHint"), field("clientId", t("client.id"), client.clientId, "text", "")),
    settingRow(t("client.secret"), t("client.secretHint"), field("clientSecret", t("client.secret"), "", "password", client.hasSecret ? t("client.saved") : "")),
    settingRow(t("client.use"), useHint(client), save));
}
