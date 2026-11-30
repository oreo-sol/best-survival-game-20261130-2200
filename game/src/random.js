// Pulau Karang — a tiny seeded random number generator.
// The island, the weather and every creature spawn come from one seed, so a
// screenshot preset (?shot=day&seed=7) always stages the same island.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    // xorshift32: cheap, deterministic, good enough for placement rolls.
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

/** Pick an integer in [min, max] from the generator. */
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Pick one element of an array. */
export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

/** A value in [min, max). */
export function randRange(rng, min, max) {
  return min + rng() * (max - min);
}

/** Shuffle a copy of an array in place, Fisher-Yates. */
export function shuffle(rng, list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
