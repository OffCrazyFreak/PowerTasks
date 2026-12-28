// Google hands out one copy of a repeating task, so once it is deleted its other copies can no longer be matched.
// The list of every chip matched by title is kept, and lent to the same chip when nothing matches it any more.
const LIMIT = 500;

let lastWrite = Promise.resolve();

// Two Calendar tabs asking at once would otherwise overwrite what the other one added.
export function withRemembered(chips, found, tasks) {
  const result = lastWrite.then(() => remember(chips, found, tasks));

  lastWrite = result.catch(() => {});

  return result;
}

async function remember(chips, found, tasks) {
  const { chipLists = {} } = await chrome.storage.local.get("chipLists");
  const known = new Map(Object.entries(chipLists));
  const result = { ...found };
  let isChanged = false;

  for (const { key } of chips) {
    const list = tasks[found[key]?.id]?.list;

    if (list && known.get(key) !== list) {
      known.delete(key);
      known.set(key, list);
      isChanged = true;
    } else if (!found[key] && known.has(key)) result[key] = { list: known.get(key), isCopy: true };
  }

  if (isChanged) await chrome.storage.local.set({ chipLists: Object.fromEntries([...known].slice(-LIMIT)) });

  return result;
}
