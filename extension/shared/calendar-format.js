// Everything that depends on how Calendar labels tasks lives here, so a change on Google's side is fixed in one file.
export const CHIP_KEY_ATTRIBUTE = "data-eventid";
export const EVENT_CHIP = "[data-eventchip]";
export const CHIP = `:is(${EVENT_CHIP}, ${EVENT_CHIP} [${CHIP_KEY_ATTRIBUTE}])`;
export const DETAILS_MARK = "data-powertasks-details";
// The start and end fields of the full event editor.
export const EDITOR_FIELDS = { startDate: "#xStDaIn", startTime: "#xStTiIn", endDate: "#xEnDaIn", endTime: "#xEnTiIn" };
export const PAST_MARK = "data-powertasks-past";
// A text that is sliding.
export const CUT_MARK = "data-powertasks-cut";
// The shown view's key is in capitals, unlike the entries of the view menu.
export const MONTH_VIEW = '[data-viewkey^="MONTH"]';
// Schedule and search results list entries in rows grouped by date.
export const SCHEDULE_ROW = '[role="rowgroup"][data-datekey]';
// Another Google account opened beside the first has an address such as /u/1/.
export const isFurtherAccount = (pathname) => /\/u\/[1-9]\d*\//.test(pathname);
export const FILL = '[style*="background-color"]';
export const LINE = '[style*="border-color"]';

// Colours are applied where Calendar sets its own inline, so a chip without that cannot be painted.
export function canPaint(element) {
  const painted = `${FILL}, ${LINE}`;

  return element.matches(painted) || Boolean(element.querySelector(painted));
}

const TASK_PREFIX = "tasks_";
const DEADLINE_PREFIX = "tasks_/dl_";
const BLOCK_PREFIX = "ttb_";

// Calendar's own summaries, such as "tasks_rollover_view", read as plain words; task ids are random.
const SUMMARY_ID = /^[a-z]+(_[a-z]+)+$/;
const PRINTABLE = /^[\x21-\x7e]{4,}$/;

export function parseChipKey(key) {
  if (key?.startsWith(DEADLINE_PREFIX)) return { id: key.slice(DEADLINE_PREFIX.length), kind: "deadline" };
  if (key?.startsWith(BLOCK_PREFIX)) return { id: key.slice(BLOCK_PREFIX.length), kind: "block" };
  if (!key?.startsWith(TASK_PREFIX)) return null;

  const id = key.slice(TASK_PREFIX.length);

  return !id || SUMMARY_ID.test(id) ? null : { id, kind: "task" };
}

export function decodeId(id) {
  try {
    return atob(id.replaceAll("-", "+").replaceAll("_", "/"));
  } catch {
    return "";
  }
}

export function webIdFrom(webViewLink) {
  if (!URL.canParse(webViewLink)) return "";

  return new URL(webViewLink).pathname.match(/^\/task\/([^/]+)/)?.[1] ?? "";
}

export function idForms(apiId, webId) {
  const forms = [apiId, decodeId(apiId), webId].filter((form) => form && PRINTABLE.test(form));

  return [...new Set(forms)];
}

export function findTask(chipId, tasksByForm) {
  // Calendar writes some ids as base64 of "<id> <owner>".
  const candidates = [chipId, ...decodeId(chipId).split(" ").slice(0, 1)];

  return candidates.map((candidate) => tasksByForm.get(candidate)).find(Boolean);
}

// Some chip ids encode "<id> <owner email>"; the owner never leaves the page.
export function shareableKey(key) {
  const id = parseChipKey(key)?.id ?? key;
  const decoded = decodeId(id);
  const isEncoded = /^[\x20-\x7e]+$/.test(decoded) && /[ @]/.test(decoded);
  const [first] = (isEncoded ? decoded : id).split(" ");

  if (!isEncoded && !id.includes("@")) return key;

  return `${key.slice(0, key.length - id.length)}${first.includes("@") ? "" : first} (owner removed)`;
}

function quote(value) {
  const escaped = value.replace(/["\\\x00-\x1f\x7f]/g, (char) => `\\${char.charCodeAt(0).toString(16)} `);

  return `"${escaped}"`;
}

export function chipSelector(keys) {
  const matches = keys.map((key) => `[${CHIP_KEY_ATTRIBUTE}=${quote(key)}]`);

  return `${CHIP}:is(${matches.join(",")}):not([${DETAILS_MARK}] *)`;
}

// Whether a chip is this task's, in any of the forms Calendar writes its id.
export function isChipOf(key, { id, webId }) {
  const chip = parseChipKey(key);

  return chip !== null && chip.kind !== "deadline" && Boolean(findTask(chip.id, new Map(idForms(id, webId).map((form) => [form, true]))));
}

// The day view of one date, keeping the Google account the given Calendar address has open.
export function dayUrl(day, address = "") {
  const account = address.match(/\/calendar\/(u\/\d+\/)/)?.[1] ?? "";

  return `https://calendar.google.com/calendar/${account}r/day/${day.split("-").map(Number).join("/")}`;
}

// Only the grid views show task chips; settings, the event editor and the year view give null.
export function viewedDay(pathname, today) {
  const found = pathname.match(/\/r(?:\/(day|week|month|agenda|customday|customweek)(?:\/(\d{4})\/(\d+)\/(\d+))?)?\/?$/);

  if (!found) return null;

  const [, view = "default", year, month, day] = found;
  const date = year ? [year, month.padStart(2, "0"), day.padStart(2, "0")].join("-") : today;

  return { view, date };
}

// Everything with a chip that is not a task: events, birthdays and the like.
export const isEventKey = (key) => Boolean(key) && !key.startsWith(TASK_PREFIX) && !key.startsWith(BLOCK_PREFIX);

// The chips of events and birthdays, told apart from tasks by their id.
export const EVERY_EVENT = `${EVENT_CHIP}[${CHIP_KEY_ATTRIBUTE}]:not([${CHIP_KEY_ATTRIBUTE}^="tasks_"],[${CHIP_KEY_ATTRIBUTE}^="ttb_"])`;
// Timed blocks, which have a height, are left out: their titles wrap and must not be held to one line.
export const EVENT_ONLY = `${EVERY_EVENT}:not([style*="height"])`;
export const isBirthdayKey = (key) => key.startsWith("bday");
// Calendar's top bar, and the date heading in it.
export const BANNER = 'header[role="banner"]';
export const BANNER_HEADING = '[role="heading"]';
// The box around a task's name, inside the chip's button. Icons are spans too, but hold no span.
// Month view puts the tick in this box as well, so the name is always its last child.
export const TITLE_BOX = '[role="button"] > span:has(> span)';
export const TITLE_CONTENT = '[role="button"] > span > span';
export const nameIn = (chip) => chip.querySelector(TITLE_BOX)?.lastElementChild ?? null;
// A sliding text has a negative indent, which shortens its scroll width, so that is added back.
export const isCut = (node) => node.clientWidth > 0
  && node.scrollWidth - (parseFloat(getComputedStyle(node).textIndent) || 0) > node.clientWidth + 1;
// A timed block has no name box: its title, time and place are spans, and any of them can be cut.
export function cutTextsIn(chip) {
  const name = nameIn(chip);
  // A wrapped line cannot slide as one, so only single lines of a block count.
  const texts = name ? [name] : [...chip.querySelectorAll(':scope [aria-hidden="true"] span')]
    .filter((span) => getComputedStyle(span).whiteSpace === "nowrap");

  return texts.filter(isCut);
}
// Anything Calendar stacks in an all-day or month row, "2 more" included.
export const STACKED_ENTRY = "[data-stacked-layout-chip-container]";
// The column of one day in day and week views.
export const DAY_COLUMN = '[role="gridcell"][data-datekey]';
// Delete boxes and the like offer choices; a task's own popup never does.
export const QUESTION_FIELD = '[role="radio"], input[type="radio"]';
// Stacked entries sit on rows of 1em, by percent of the week; timed ones by pixels.
export const isStackedInPlace = ({ style }) => style.top.endsWith("em") && [style.left, style.width].every((value) => Number.isFinite(parseFloat(value)));
export const isTimed = ({ style }) => style.height.endsWith("px");

export const DEADLINE_CHIP = `${EVENT_CHIP}[${CHIP_KEY_ATTRIBUTE}^="tasks_/dl_"]`;
// Every box that stands for one day, in the grid views.
export const DAY_CELL = 'div[data-datekey]:not([role="presentation"])';
// The attribute Calendar's layout knows a stacked entry by.
export const STACKED_MARK = "data-stacked-layout-chip-container";
// Only the calendar itself takes a drop: not the top bar over it, nor a box such as "2 more" on it.
export const isOnGrid = (node) => Boolean(node?.closest('[role="main"]') && !node.closest('[role="dialog"]'));
// The copy of an entry that follows the pointer while it is dragged.
export const GHOST_CLASS = "powertasks-ghost";

// Week view lays an all-day box over the day's whole column; the column is taken, so two cells always compare.
export function cellAt(cells, x, y) {
  let found = null;
  let height = 0;

  for (const cell of cells) {
    const box = cell.getBoundingClientRect();

    if (x >= box.left && x < box.right && y >= box.top && y < box.bottom && box.height > height) {
      found = cell;
      height = box.height;
    }
  }

  return found;
}

export const chipKeyOf = (chip) => chip.getAttribute(CHIP_KEY_ATTRIBUTE);
export const dayOfCell = (cell) => dayFromKey(cell.dataset.datekey);

// Calendar numbers its day cells as (year - 1970) * 512 + month * 32 + day.
export function dayFromKey(dateKey) {
  const key = Number(dateKey);
  const parts = [1970 + Math.floor(key / 512), Math.floor((key % 512) / 32), key % 32];

  return parts.map((part) => String(part).padStart(2, "0")).join("-");
}

// Chinese, Japanese, Korean and Turkish name the half of the day before the time.
export const DAY_HALF = "午前|午後|上午|下午|凌晨|晚上|中午|오전|오후|ÖÖ|ÖS";
const AFTERNOON = /^(p|午後|下午|晚上|中午|오후|ÖS)/i;
const CLOCK = `(?:(${DAY_HALF})\\s?)?(\\d{1,2})(?::(\\d{2}))?(?:\\s?([ap])\\.?\\s?m(?![a-z])\\.?)?`;
// What Calendar puts between two times in each of its languages.
const UNTIL = "–|-|~|～|〜|至|до|(?<![a-z])(?:to|bis|à|a|do|tot|ile|sampai)(?![a-z])";
const TIME_RANGE = new RegExp(`${CLOCK}\\s*(?:${UNTIL})\\s*${CLOCK}`, "i");

export function toMinutes(hour, minute = "0", half) {
  const hours = half ? (Number(hour) % 12) + (AFTERNOON.test(half) ? 12 : 0) : Number(hour);

  return hours * 60 + Number(minute);
}

// The end of "16:00 to 18:00" or "4 – 5:30pm" in minutes, or nothing when a single time or none is given.
export function endMinutes(text) {
  const range = text.match(TIME_RANGE);

  if (!range) return null;

  const [, fromBefore, fromHour, fromMinute, fromAfter, before, hour, minute, after] = range;
  const fromHalf = fromAfter ?? fromBefore;
  // "午後2:00～3:30" names the half once, for both.
  const half = after ?? before ?? fromBefore;

  // "Shifts 8-10" in a title is not a time.
  if (!minute && !half) return null;

  const ends = toMinutes(hour, minute, half);

  // Past midnight, it ends tomorrow.
  return ends < toMinutes(fromHour, fromMinute, fromHalf ?? half) ? ends + 24 * 60 : ends;
}

// An event of an earlier day is over; one of today only once its end time has passed.
export function isOver({ day, ends }, { today, minutes }, { keepTodayEvents = false } = {}) {
  if (day !== today) return day < today;

  return !keepTodayEvents && ends !== null && ends <= minutes;
}

// Google's editor and its read-only details card have different button bars.
const SAVE = /^(save|spremi|shrani|speichern|enregistrer|guardar|salva|salvar|opslaan|zapisz|kaydet|simpan|保存|儲存|저장|сохранить)$/i;
const DEADLINE = /^(?:(?:add|edit|set|change|remove) (?:a )?)?deadline(?=$|[,:]|\s+\d)|(?<!\p{L})(rok|frist|scadenza|fecha límite|échéance|date limite|fälligkeitsdatum|data limite|prazo|termin ostateczny|son tarih|batas waktu)(?!\p{L})|^(dodaj|edytuj|usuń|zmień) termin(?!\p{L})|^deadline (toevoegen|bewerken|verwijderen|wijzigen)|期限|截止时间|截止時間|마감|срок/iu;

export function editorControls(dialog) {
  let save;
  let hasDeadline = false;
  const controls = dialog.querySelectorAll('button,[role="button"],input,[role="combobox"],[role="textbox"],[tabindex]');

  for (const control of controls) {
    if (control.closest(".powertasks-row") || !control.getClientRects().length) continue;
    if (control.closest('[aria-hidden="true"]')) continue;
    if (control.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) === false) continue;
    const button = control.matches('button,[role="button"]');
    const labels = [control.getAttribute("aria-label"), control.getAttribute("data-tooltip"), control.title];
    if (button) labels.push(control.textContent.trim());
    if (button && labels.some((label) => label && SAVE.test(label))) save = control;
    if (control.matches(':disabled,[aria-disabled="true"]')) continue;
    if (labels.some((label) => label && DEADLINE.test(label))) hasDeadline = true;
  }
  return { save, hasDeadline };
}

// The task list dropdown of the editor. Each option's value is the list's API id decoded; the default list's is "~default".
const LIST_OPTION = '[role="listbox"] [role="option"][data-value]';
const DEFAULT_LIST = "~default";

export const listValue = (listId) => (decodeId(listId).endsWith(":0:0") ? DEFAULT_LIST : decodeId(listId));
export const listIdFor = (value, listIds) => listIds.find((id) => listValue(id) === value);
export const listOption = (listId) => `${LIST_OPTION}[data-value=${quote(listValue(listId))}]`;

// The editor's list row: the row itself, the column its dropdown sits in, and the list picked now.
export function listRow(dialog, listIds) {
  const option = [...dialog.querySelectorAll(`${LIST_OPTION}[aria-selected="true"]`)]
    .find((node) => listIdFor(node.dataset.value, listIds));

  if (!option) return null;

  for (let row = option.parentElement; row && row !== dialog; row = row.parentElement) {
    const [icon, column] = row.children;

    if (column?.querySelector('[role="combobox"]') && icon.querySelector("i,svg")) {
      return { row, column, list: listIdFor(option.dataset.value, listIds) };
    }
  }

  return null;
}

// The small colour square beside the title of a task's details card.
export function titleSquare(dialog) {
  const heading = dialog.querySelector('[role="heading"]');

  return [...dialog.querySelectorAll('div[style*="background-color"]:empty')]
    .find((node) => node.offsetWidth <= 20 && heading && node.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING);
}
