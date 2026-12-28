import { Backdrop } from "./home/backdrop.js";
import { setUpLanguagePicker } from "./picker.js";

setUpLanguagePicker();

const backdrop = new Backdrop(document.getElementById("backdrop"));
const calm = window.matchMedia("(prefers-reduced-motion:reduce)");

function syncMotion() {
  backdrop.run(!calm.matches && !document.hidden);
}

let settling;
window.addEventListener("resize", () => {
  clearTimeout(settling);
  settling = setTimeout(() => backdrop.resize(), 150);
});
document.addEventListener("visibilitychange", syncMotion);
calm.addEventListener("change", syncMotion);
syncMotion();
