import { dayKey } from "../shared/dates.js";
import { OWN_FIELDS } from "../shared/task-fields.js";
import { colourPicker } from "../ui/colour-picker.js";
import { redraw } from "../ui/controls.js";
import { dateField } from "../ui/date-field.js";
import { priorityPicker } from "../ui/priority-picker.js";
import { listOptions, selectField } from "../ui/select-field.js";
import { t } from "../shared/i18n/index.js";

// The New task window's picks, drawn with the same controls as Calendar's editor.
export function createTaskFields(form, { lists, settings }) {
  const holder = (field) => form.querySelector(`[data-field="${field}"]`);
  const slot = (field) => holder(field).querySelector(".slot") ?? holder(field);
  const picked = { list: lists[0]?.id ?? "", colour: null, priority: null };
  const day = dateField({ label: t("add.date"), name: "day", value: dayKey(new Date()) });
  const deadline = dateField({ label: t("details.deadline"), name: "deadline" });

  function pick(field, value) {
    picked[field] = value;
    draw();
  }

  function draw() {
    redraw(slot("list"), selectField({
      id: "list", label: t("add.list"), value: picked.list, options: listOptions(lists, settings), onPick: (value) => pick("list", value),
    }));
    redraw(slot("colour"), colourPicker({
      id: "colour", value: picked.colour ?? settings.lists[picked.list]?.colour, resetLabel: t("task.useListColour"), onPick: (value) => pick("colour", value),
    }));
    redraw(slot("priority"), priorityPicker(picked.priority, (value) => pick("priority", value)));
  }

  holder("date").append(day);
  holder("deadline").append(deadline);
  for (const [field, setting] of Object.entries(OWN_FIELDS)) holder(field).hidden = !settings[setting];
  draw();

  // A field switched off is never sent.
  return () => ({
    list: picked.list,
    day: day.value,
    deadline: settings[OWN_FIELDS.deadline] ? deadline.value : "",
    colour: settings[OWN_FIELDS.colour] ? picked.colour : null,
    priority: settings[OWN_FIELDS.priority] ? picked.priority : null,
  });
}
