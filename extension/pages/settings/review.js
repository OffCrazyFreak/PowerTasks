import { element } from "../../ui/dom.js";
import { settingRow } from "./setting-row.js";
import { t } from "../../shared/i18n/index.js";

// Edge can install from either store. The installed id tells us which listing accepts a review.
export function reviewStore(id) {
  if (id === "bgibfkohcdmbiebpfpmjljkenimbklod") {
    return { name: "the Chrome Web Store", href: `https://chromewebstore.google.com/detail/powertasks/${id}/reviews` };
  }
  if (id === "hnebejfhdmbknnllnhlhfikfhncopilj") {
    return { name: "Microsoft Edge Add-ons", href: `https://microsoftedge.microsoft.com/addons/detail/powertasks/${id}` };
  }

  return null;
}

export function reviewRow() {
  const store = reviewStore(chrome.runtime.id);
  if (!store) return null;

  const link = element("a", {
    class: "tonal", href: store.href, target: "_blank", rel: "noreferrer", text: t("review.write"),
  });

  return settingRow(t("review.rate"), t("review.share", { store: store.name }), link);
}
