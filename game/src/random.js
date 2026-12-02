// EMBERKEEPER — seeded randomness: one small deterministic generator.
// Live play seeds it from the clock; the screenshot scenes seed it fixed, so the
// same seed always stages the same frame.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  constructor(seed) {
    this.next = mulberry32(seed);
  }

  // Float in [min, max).
  range(min, max) {
    return min + this.next() * (max - min);
  }

  // Integer in [min, max] inclusive.
  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  // True with probability p (0..1).
  chance(p) {
    return this.next() < p;
  }

  // One element of an array; undefined for an empty list instead of an
  // out-of-range index.
  pick(list) {
    if (list.length === 0) return undefined;
    return list[Math.floor(this.next() * list.length)];
  }

  // Angle in radians, uniform over the circle.
  angle() {
    return this.next() * Math.PI * 2;
  }
}
