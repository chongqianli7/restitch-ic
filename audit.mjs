// Replay the recorded labels minute by minute, independently of the interval
// sweep. One bit for each uncertain row gives at most 1,024 interpretations.
export function replay({ span, target, rows, effects }) {
  if (
    !Number.isInteger(span) ||
    span < 1 ||
    span > 1440 ||
    !Number.isInteger(target) ||
    target < 1 ||
    target > span ||
    !Array.isArray(rows) ||
    !rows.length ||
    rows.length > 10 ||
    !Array.isArray(effects) ||
    effects.length !== rows.length
  )
    throw Error("Invalid timeline");
  let n = 0;
  const flags = effects.map((label, i) => {
    const [a, b] = rows[i];
    if (
      !Number.isInteger(a) ||
      !Number.isInteger(b) ||
      a < 0 ||
      a >= b ||
      b > span ||
      (i && rows[i - 1][0] > a)
    )
      throw Error("Invalid range");
    if (label === "UNCLEAR") return 1 << n++;
    if (label === "ACTIVE") return -1;
    if (label === "PASSIVE") return 0;
    throw Error("Unknown effect");
  });
  const scenarios = 1 << n;
  let passing = 0,
    guaranteed,
    possible;
  for (let mask = 0; mask < scenarios; mask++) {
    const busy = new Uint8Array(span);
    rows.forEach(([a, b], i) => {
      if (flags[i] === -1 || mask & flags[i]) busy.fill(1, a, b);
    });
    let left = 0,
      best = [span, span];
    for (let t = 0; t < span; t++) {
      if (busy[t]) left = t + 1;
      else if (t + 1 - left > best[1] - best[0]) best = [left, t + 1];
    }
    if (best[1] - best[0] >= target) passing++;
    if (mask === 0) possible = best;
    if (mask === scenarios - 1) guaranteed = best;
  }
  return {
    scenarios,
    passing,
    possible,
    guaranteed,
    assessment:
      passing === 0 ? "SHORT" : passing === scenarios ? "CLEAR" : "REVIEW",
  };
}
