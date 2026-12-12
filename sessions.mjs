// Coding sessions from WakaTime "durations": blocks of continuous activity, { time, duration } in seconds.
// Blocks that are closer together than the gap belong to one session. A break of the gap or longer ends it.
// The length of a session is the time from its first block to its last block, small pauses inside included.

// Blocks -> runs [start, end]. Used per day for the cache (a handful of runs instead of hundreds of blocks) and again over all days.
export function mergeBlocks(blocks, gapSec) {
  const runs = [];
  for (const b of [...blocks].sort((x, y) => x.time - y.time)) {
    const end = b.time + b.duration, last = runs[runs.length - 1];
    if (last && b.time - last[1] < gapSec) last[1] = Math.max(last[1], end); // also overlapping blocks (several projects at once)
    else runs.push([b.time, end]);
  }
  return runs.map(([s, e]) => [Math.round(s), Math.round(e)]);
}

// Longest session over the runs of many days. The runs are joined here and not per day, so a session across midnight counts as one.
export function longestSession(runs, gapSec) {
  const joined = mergeBlocks(runs.map(([s, e]) => ({ time: s, duration: e - s })), gapSec);
  return Math.max(0, ...joined.map(([s, e]) => e - s));
}
