import { isColour, PALETTE } from "../shared/colours.js";
import { element } from "./dom.js";
import { t } from "../shared/i18n/index.js";

export const COLOUR_MENU_CSS = `
.powertasks-menu{display:grid;grid-template-columns:repeat(8,24px);gap:6px;padding:4px 12px;width:max-content}
.powertasks-menu .swatch{width:24px;height:24px;border:0;border-radius:50%;padding:0;cursor:pointer}
.powertasks-menu .swatch:hover{box-shadow:0 0 0 3px color-mix(in srgb,currentColor 25%,transparent)}
.powertasks-menu .swatch:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.powertasks-menu .swatch[aria-pressed="true"]{outline:2px solid currentColor;outline-offset:2px}
.powertasks-menu label,.powertasks-menu form{grid-column:1/-1;display:flex;align-items:center;gap:8px;margin-top:4px}
.powertasks-menu input[type=color]{width:24px;height:24px;border:0;padding:0;background:none;cursor:pointer}
.powertasks-menu input::-webkit-color-swatch-wrapper{padding:0}
.powertasks-menu input::-webkit-color-swatch{border:0;border-radius:50%}
.powertasks-menu input[type=text]{width:9em;height:32px;border:0;border-radius:4px;padding:4px 10px;background:var(--pt-field);color:inherit;font:inherit}
.powertasks-menu input:focus-visible{outline:2px solid var(--pt-acc)}
.powertasks-menu .apply,.powertasks-menu .reset{border:0;background:none;font:inherit;font-weight:500;color:var(--pt-acc);cursor:pointer;border-radius:16px;padding:6px 12px}
.powertasks-menu .apply{margin-inline-start:auto}
.powertasks-menu .reset{grid-column:1/-1;justify-self:start;margin-inline-start:-12px}
.powertasks-menu :is(.apply,.reset):hover{background:color-mix(in srgb,currentColor 10%,transparent)}
.powertasks-menu :is(.apply,.reset):focus-visible{outline:2px solid var(--pt-acc)}
`;

// The system's colour window can close the toolbar menu before it answers, so there the colour is typed.
function hexField(value, onPick) {
  const input = element("input", { type: "text", value: value ?? "", placeholder: "#4285f4", maxlength: 7, "aria-label": t("picker.hex"), pattern: "#[0-9a-fA-F]{6}", required: true });

  return element("form", { onsubmit: (event) => {
    event.preventDefault();

    const colour = event.currentTarget.firstElementChild.value.toLowerCase();

    if (!isColour(colour)) return;
    event.currentTarget.closest("[popover]")?.hidePopover();
    onPick(colour);
  } }, input, element("button", { class: "apply", text: t("common.apply") }));
}

function nativeField(value, onPick) {
  const input = element("input", { type: "color", value: value ?? "#4285f4", onchange: (event) => {
    event.target.closest("[popover]")?.hidePopover();
    onPick(event.target.value);
  } });

  return element("label", {}, input, t("picker.own"));
}

export function createColourMenu({ id, value, resetLabel, isTyped, onPick }) {
  const swatches = PALETTE.map(({ name, colour }) => {
    const swatch = element("button", {
      type: "button",
      class: "swatch",
      title: t(`colour.${name}`),
      "aria-label": t(`colour.${name}`),
      "data-focus": `${id}-${colour}`,
      "aria-pressed": String(colour === value),
      onclick: () => onPick(colour),
    });

    swatch.style.background = colour;

    return swatch;
  });
  const reset = resetLabel && element("button", { type: "button", class: "reset", text: resetLabel, onclick: () => onPick(null) });
  const own = isTyped ? hexField(value, onPick) : nativeField(value, onPick);

  return element("div", { class: "powertasks-menu" }, ...swatches, own, reset);
}
