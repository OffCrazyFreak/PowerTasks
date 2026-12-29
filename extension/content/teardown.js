import { DETAILS_MARK, PAST_MARK } from "../shared/calendar-format.js";
import { restoreLayout } from "./reflow.js";

// Takes back everything added to Calendar's page, so hidden lists show again without a reload.
export function removeFromPage() {
  restoreLayout();
  document.querySelectorAll("#powertasks-colours, #powertasks-page, .powertasks-toast, .powertasks-row, .powertasks-colour, .powertasks-tip, .powertasks-ghost, #powertasks-move").forEach((node) => node.remove());
  document.querySelectorAll(`[${DETAILS_MARK}]`).forEach((node) => node.removeAttribute(DETAILS_MARK));
  // An updated script must not mistake what an older one marked for its own.
  for (const mark of ["data-powertasks-editor", "data-powertasks-square"]) {
    document.querySelectorAll(`[${mark}]`).forEach((node) => node.removeAttribute(mark));
  }
  document.querySelectorAll(".powertasks-beside").forEach((node) => node.classList.remove("powertasks-beside"));
  document.querySelectorAll("[data-powertasks-dragging]").forEach((node) => node.removeAttribute("data-powertasks-dragging"));
  document.querySelectorAll(`[${PAST_MARK}]`).forEach((node) => node.removeAttribute(PAST_MARK));
}
