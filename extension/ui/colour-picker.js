import { PALETTE } from "../shared/colours.js";
import { createColourMenu } from "./colour-menu.js";
import { element } from "./dom.js";
import { dropdown } from "./dropdown.js";
import { t } from "../shared/i18n/index.js";

// A colour dot that opens the colour menu. With `bare` it is the dot alone, as in the rows of a table.
export function colourPicker({ id, label = t("details.colour"), value, resetLabel, isTyped, bare, onPick }) {
  const dot = element("i");
  const name = PALETTE.find((entry) => entry.colour === value)?.name;
  const content = createColourMenu({ id, value, resetLabel, isTyped, onPick });
  const box = dropdown({ id, label, value: name ? t(`colour.${name}`) : value, popup: "dialog", face: bare ? [] : [dot], content, bare });

  (bare ? box.firstElementChild : dot).style.background = value ?? "";

  return box;
}
