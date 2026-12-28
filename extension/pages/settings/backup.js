import { askToSendSettings } from "../../shared/data-consent.js";
import { dayKey, stampLabel } from "../../shared/dates.js";
import { exportSettings, importRisks, importSettings } from "../../shared/settings-file.js";
import { switchControl } from "../../ui/controls.js";
import { element } from "../../ui/dom.js";
import { termsLine } from "../../ui/terms-line.js";
import { readCalendarStatus } from "../calendar-status.js";
import { settingRow } from "./setting-row.js";
import { t } from "../../shared/i18n/index.js";

function download(settings) {
  const url = URL.createObjectURL(new Blob([exportSettings(settings)], { type: "application/json" }));

  element("a", { href: url, download: `powertasks-settings-${dayKey(new Date())}.json` }).click();
  URL.revokeObjectURL(url);
}

// An unreadable file goes on to the background, which says what is wrong with it.
function mayImport(settings, text) {
  try {
    const risks = importRisks(settings, importSettings(text));

    return !risks.length || confirm(t("backup.importAsk", { risks: risks.join(" ") }));
  } catch {
    return true;
  }
}

async function copyDiagnostics(button) {
  const page = await readCalendarStatus();

  if (page) await navigator.clipboard.writeText(page.diagnostics);
  button.textContent = page ? t("common.copied") : t("backup.openFirst");
}

function driveStatus({ syncDrive }, { at, error }) {
  if (!syncDrive) return t("backup.about");
  if (error) return t("backup.notSynced", { error });

  return at ? t("backup.synced", { time: stampLabel(at) }) : t("backup.about");
}

export function backupSection({ settings, driveSync, isConnected }, actions) {
  const sync = switchControl({
    id: "syncDrive", label: t("backup.drive"), isOn: settings.syncDrive,
    onChange: async (isOn) => {
      if (isOn && (await askToSendSettings())) return actions.run("enableDriveSync");

      return actions.change({ syncDrive: false });
    },
  });
  const file = element("input", {
    type: "file",
    accept: "application/json,.json",
    hidden: true,
    onchange: async () => {
      const [chosen] = file.files;

      if (!chosen) return;

      const text = await chosen.text();

      // Emptied, so the same file can be picked again.
      file.value = "";
      if (mayImport(settings, text)) await actions.run("importSettings", { text });
    },
  });
  const button = (text, id, onclick) => element("button", { type: "button", class: "tonal", "data-focus": id, text, onclick });
  return [
    settingRow(t("backup.drive"), driveStatus(settings, driveSync), sync, settings.syncDrive && Boolean(driveSync.error)),
    // Switching sync on also signs in.
    !isConnected && termsLine(),
    settingRow(t("backup.file"), t("backup.fileHint"), element("span", { class: "buttons" },
      button(t("backup.export"), "export", () => download(settings)), button(t("backup.import"), "import", () => file.click()), file)),
  ];
}

export function diagnosticsRow() {
  const copy = element("button", { type: "button", class: "tonal", "data-focus": "diagnostics", text: t("common.copyDiagnostics"), onclick: (event) => copyDiagnostics(event.target) });

  return settingRow(t("backup.diagnostics"), t("backup.diagnosticsHint"), copy);
}
