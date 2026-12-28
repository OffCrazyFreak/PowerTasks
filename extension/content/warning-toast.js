import { element } from "../ui/dom.js";
import { t } from "../shared/i18n/index.js";

export function createToast(readDiagnostics) {
  let toast = null;
  let dismissed = "";

  async function copy(button) {
    await navigator.clipboard.writeText(readDiagnostics());
    button.textContent = t("common.copied");
  }

  function build({ kind, message }) {
    const copyButton = element("button", { type: "button", text: t("common.copyDiagnostics"), onclick: () => copy(copyButton) });
    const dismiss = element("button", {
      type: "button",
      text: t("common.dismiss"),
      onclick: () => {
        dismissed = kind;
        toast.remove();
      },
    });

    return element("div", { class: "powertasks-toast", role: "status" },
      element("p", { text: `PowerTasks: ${message}` }), copyButton, dismiss);
  }

  return {
    show(warning) {
      toast?.remove();
      toast = null;

      if (!warning || warning.kind === dismissed) return;

      toast = build(warning);
      document.body.append(toast);
    },
  };
}
