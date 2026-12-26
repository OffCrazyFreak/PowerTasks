import { element } from "../../ui/dom.js";
import { settingRow } from "./setting-row.js";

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
  const hint = "After switching, reconnect Google Tasks under Lists.";

  return hasServer ? `${hint} Save both fields empty to use one-click sign-in.` : hint;
}

export function clientSection({ client }, actions) {
  const save = element("button", {
    type: "button", class: "tonal", "data-focus": "saveClient", text: "Save",
    onclick: () => actions.run("saveClient", { clientId: typed.clientId ?? client.clientId, clientSecret: typed.clientSecret }),
  });
  const copy = element("button", {
    type: "button", class: "text", text: "Copy",
    onclick: async (event) => {
      await navigator.clipboard.writeText(client.redirectUri);
      event.target.textContent = "Copied";
    },
  });

  return element("details", { open: isOpen ?? (!client.hasSecret && !client.hasServer), ontoggle: (event) => { isOpen = event.target.open; } },
    element("summary", { text: client.hasServer ? "Advanced Google sign-in (optional)" : "Set up Google sign-in" }),
    element("p", { text: client.hasServer
      ? "Most people can leave this alone. Use it if you manage your own Google Cloud project and want to sign in directly with Google without using the PowerTasks sign-in server."
      : "This build needs a Google Cloud web client to sign in. Enter its ID and secret below." }),
    element("p", { text: "This changes how you sign in. It doesn’t change your Google account or move your tasks." }),
    settingRow("Redirect address", `Add this to your Google client: ${client.redirectUri}`, copy),
    settingRow("Client ID", "From your Google Cloud web client", field("clientId", "Client ID", client.clientId, "text", "")),
    settingRow("Client secret", "Stays in this browser", field("clientSecret", "Client secret", "", "password", client.hasSecret ? "Saved" : "")),
    settingRow("Use this client", useHint(client), save));
}
