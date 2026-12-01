// Seeded random numbers (mulberry32), so a seed replays the same garden.
// Every shuffle, weather roll and pest roll in the game goes through one of these.

/** A small, fast seeded generator: returns a float in [0, 1). */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one entry from a list, weighted by each entry's `chance`. */
export function pickWeighted(rng, entries) {
  let total = 0;
  for (const entry of entries) total += entry.chance;
  let roll = rng() * total;
  for (const entry of entries) {
    roll -= entry.chance;
    if (roll <= 0) return entry;
  }
  return entries[entries.length - 1];
}

/** An integer from 0 to `max - 1`. */
export function randomInt(rng, max) {
  return Math.floor(rng() * max);
}

/** Shuffle a copy of an array in place, with the seeded generator. */
export function shuffle(rng, list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomInt(rng, i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}
