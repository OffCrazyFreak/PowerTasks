// What is picked in the editor is shown on the page at once, but saved only when Google's Save is pressed.
const WAIT_FOR_GOOGLE = 20 * 1000;

// The task and settings as they will be once the picks are saved.
export function withDraft(task, settings, draft) {
  if (!draft || task.id !== draft.id) return { task, settings };

  const { list, colour, priority, deadline } = draft.values;
  const pick = (record, value) => (value === undefined ? record : { ...record, [draft.id]: value ?? undefined });

  return {
    task: { ...task, ...(list && { list }), ...(deadline !== undefined && !task.isCopy && { deadline }) },
    settings: { ...settings, taskColours: pick(settings.taskColours, colour), priorities: pick(settings.priorities, priority) },
  };
}

export function createDraft({ save, onChange }) {
  let open = null;
  // Saved picks stay on show until the data read from Google and the settings have them.
  let sent = null;
  let timer = 0;

  const drop = () => {
    sent = null;
    clearTimeout(timer);
  };

  return {
    get current() {
      // Reopened before the save has arrived, the editor still shows what was saved.
      if (open && sent?.id === open.id) return { id: open.id, values: { ...sent.values, ...open.values } };

      return open ?? sent;
    },
    start(id) {
      if (open?.id !== id) open = { id, values: {}, isSaving: false };

      return this.current.values;
    },
    set(field, value) {
      if (!open) return;
      open.values[field] = value;
      onChange();
    },
    noteSave(isSaving) {
      if (open) open.isSaving = isSaving;
    },
    // The editor has closed: kept after Save, thrown away after Close, Escape or a click outside.
    close() {
      if (!open) return;

      const closed = open;

      open = null;
      if (closed.isSaving && Object.keys(closed.values).length) {
        drop();
        sent = closed;
        timer = setTimeout(() => {
          drop();
          onChange();
        }, WAIT_FOR_GOOGLE);
        save(closed.id, closed.values);
      }
      onChange();
    },
    settle(task, settings) {
      if (!sent || task?.id !== sent.id) return;

      const { list, colour, priority, deadline } = sent.values;
      const isThere = (list === undefined || task.list === list)
        && (deadline === undefined || task.deadline === deadline)
        && (colour === undefined || (settings.taskColours[sent.id] ?? null) === colour)
        && (priority === undefined || (settings.priorities[sent.id] ?? null) === priority);

      if (isThere) drop();
    },
    get sentId() {
      return sent?.id;
    },
  };
}
