import { element } from "./dom.js";
import { t, tNodes } from "../shared/i18n/index.js";
import { siteUrl } from "../shared/site.js";

// Shown beside the first Connect button, so the terms can be read before agreeing; afterwards just the links.
export function termsLine(isAccepted = false) {
  const link = (path, text) => element("a", { href: siteUrl(path), target: "_blank", rel: "noreferrer", text });

  if (isAccepted) return element("p", { class: "terms" }, link("/terms-of-use", t("terms.terms")), " · ", link("/privacy-policy", t("terms.privacy")));

  return element("p", { class: "terms" }, ...tNodes("terms.accept", {
    terms: link("/terms-of-use", t("terms.terms")), privacy: link("/privacy-policy", t("terms.privacy")),
  }));
}
