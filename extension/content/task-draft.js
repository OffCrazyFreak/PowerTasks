// What is picked in the editor is shown on the page at once, but saved only when Google's Save is pressed.
const WAIT_FOR_GOOGLE = 20 * 1000;

// The task and settings as they will be once the picks are saved.
export function withDraft(task, settings, draft) {
  if (!draft) return { task, settings };

  const { list, colour, priority, deadline } = draft.values;
  const pick = (record, value) => (value === undefined ? record : { ...record, [draft.id]: value ?? undefined });

  return {
    task: { ...task, ...(list && { list }), ...(deadline !== undefined && !task.isCopy && { deadline }) },
    settings: { ...settings, taskColours: pick(settings.taskColours, colour), priorities: pick(settings.priorities, priority) },
  };
}

export function createDraft({ save, onChange }) {
  let open = null;
  // Saved picks, by task, stay on show until the data read from Google and the settings have them.
  const sent = new Map();

  const drop = (id) => {
    clearTimeout(sent.get(id)?.timer);
    sent.delete(id);
  };

  // What to show for a task: what was saved and is still on its way, under what is picked now.
  const of = (id) => {
    const values = { ...sent.get(id)?.values, ...(open?.id === id && open.values) };

    return Object.keys(values).length ? { id, values } : null;
  };

  return {
    of,
    get all() {
      return [open?.id, ...sent.keys()].filter(Boolean).map(of);
    },
    start(id) {
      if (open?.id !== id) open = { id, values: {}, isSaving: false };

      return of(id)?.values ?? {};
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

      const { id, values, isSaving } = open;

      open = null;
      if (isSaving && Object.keys(values).length) {
        const kept = { ...sent.get(id)?.values, ...values };

        drop(id);
        sent.set(id, {
          values: kept,
          timer: setTimeout(() => {
            drop(id);
            onChange();
          }, WAIT_FOR_GOOGLE),
        });
        save(id, values);
      }
      onChange();
    },
    settle(tasksById, settings) {
      for (const [id, { values }] of sent) {
        const task = tasksById.get(id);
        const { list, colour, priority, deadline } = values;
        const isThere = task
          && (list === undefined || task.list === list)
          && (deadline === undefined || task.deadline === deadline)
          && (colour === undefined || (settings.taskColours[id] ?? null) === colour)
          && (priority === undefined || (settings.priorities[id] ?? null) === priority);

        if (isThere) drop(id);
      }
    },
  };
}
