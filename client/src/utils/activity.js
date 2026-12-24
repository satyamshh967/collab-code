export const SAMPLES = 240;
export const TICK_MS = 250; // so a line is the last minute, newest on the right

export const nextLevel = (level, edits) => {
  const next = level * 0.55 + edits;
  return next < 0.05 ? 0 : next;
};

/**
 * Polyline points in a 0 0 SAMPLES-1 64 box. Heights ease towards the top instead of hitting it,
 * and the last point waits past the right edge to slide in.
 */
export const toPoints = (levels) => {
  const line = levels.map((level, x) => `${x},${(4 + 56 * Math.exp(-level / 3.5)).toFixed(1)}`);
  return `-9,60 ${line.join(' ')} ${SAMPLES + 9},60`; // ends on the baseline so the fill closes along it
};

/** Counts the edits people share through Yjs awareness and keeps one line of levels per user id. */
export const trackActivity = (awareness) => {
  const counted = new Map(); // awareness client -> edits already seen
  const pending = new Map(); // user id -> edits since the last tick
  const lines = new Map();

  const onChange = ({ added, updated, removed }) => {
    removed.forEach((client) => counted.delete(client));
    [...added, ...updated].forEach((client) => {
      const { user, selection } = awareness.getStates().get(client) || {};
      if (!user?.id || !Number.isInteger(selection?.edits)) return;
      const fresh = selection.edits - (counted.get(client) ?? selection.edits);
      counted.set(client, selection.edits);
      if (fresh > 0) pending.set(user.id, (pending.get(user.id) || 0) + fresh);
    });
  };
  awareness.on('change', onChange);

  return {
    lines,
    tick() {
      // A line that has gone flat was drawn flat last time, so it needs no more work
      lines.forEach((levels, id) => { if (!levels.some(Boolean)) lines.delete(id); });
      pending.forEach((_, id) => { if (!lines.has(id)) lines.set(id, Array(SAMPLES + 1).fill(0)); });
      lines.forEach((levels, id) => {
        levels.shift();
        levels.push(nextLevel(levels[levels.length - 1], Math.min(4, pending.get(id) || 0)));
      });
      pending.clear();
    },
    stop: () => awareness.off('change', onChange)
  };
};
