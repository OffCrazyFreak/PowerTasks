// Google leaves a copy moved on its own behind when the repeat restarts, so a copy Undo put back moves alone from then on.
const KEPT = 50;

async function readUndone() {
  const { undoneRestarts = [] } = await chrome.storage.local.get("undoneRestarts");

  return undoneRestarts;
}

export async function noteUndone(id) {
  await chrome.storage.local.set({ undoneRestarts: [...(await readUndone()), id].slice(-KEPT) });
}

export async function movingUndoneAlone(moves) {
  const undone = await readUndone();

  return moves.map((move) => {
    if (!undone.includes(move.id)) return move;

    const { isSeries, ...alone } = move;

    return alone;
  });
}
