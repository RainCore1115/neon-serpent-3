// NEON SERPENT — a tiny seeded random number generator.
// Used whenever a scene must be reproducible (screenshot modes pass a seed);
// live play falls back to Math.random through the same interface.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  if (seed === undefined || seed === null) return Math.random;
  return mulberry32(seed);
}

export function pickInt(rng, min, maxExclusive) {
  return min + Math.floor(rng() * (maxExclusive - min));
}

export function pickFrom(rng, list) {
  return list[Math.floor(rng() * list.length)];
}
