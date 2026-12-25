/** Master timing for the card. All values in seconds, matched to the score. */
export const TIMING = {
  total: 114,
  overture: { in: 0.5, out: 5.5, gone: 6.7 },
  eve: {
    start: 7.0,
    labelIn: 7.2,
    labelOut: 12.9,
    quote1In: 10.6,
    quote1Out: 15.1,
    quote2In: 15.9,
    quote2Out: 20.3,
    sourceIn: 16.2,
    sourceOut: 20.5,
    transitionStart: 25.0,
    bloomStart: 32.0,
    bloomPeak: 36.6,
    bloomEnd: 41.4,
  },
  morning: {
    labelIn: 43.4,
    labelOut: 50.6,
    captionIn: 46.9,
    captionOut: 57.2,
  },
  note: {
    scrimIn: 59.9,
    scrimFull: 61.5,
    salutationIn: 61.0,
    blocks: [
      { in: 62.2, out: 70.0 },
      { in: 70.6, out: 82.0 },
      { in: 82.6, out: 88.6 },
      { in: 89.2, out: 93.8 },
    ],
    outStart: 94.2,
    scrimOutEnd: 96.3,
  },
  finale: {
    start: 96.5,
    eyebrowIn: 96.8,
    titleIn: 97.1,
    gmomIn: 98.7,
    ruleIn: 99.7,
    signIn: 100.4,
  },
} as const;

export const NOTE_STARTS = [
  TIMING.note.blocks[0].in,
  TIMING.note.blocks[1].in,
  TIMING.note.blocks[2].in,
  TIMING.note.blocks[3].in,
];

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

export function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Envelope: 0 before a, ramps to 1 over `fadeIn`, holds, ramps down over `fadeOut` to 0 at b. */
export function envelope(t: number, a: number, b: number, fadeIn = 0.6, fadeOut = 0.6): number {
  if (t <= a || t >= b) return 0;
  const up = fadeIn <= 0 ? 1 : smoothstep(a, a + fadeIn, t);
  const down = fadeOut <= 0 ? 1 : 1 - smoothstep(b - fadeOut, b, t);
  return Math.min(up, down);
}

/** Which note block is on screen at time t, or -1 if none. */
export function noteIndexAt(t: number): number {
  const blocks = TIMING.note.blocks;
  for (let i = 0; i < blocks.length; i++) {
    if (t >= blocks[i].in - 0.35 && t <= blocks[i].out + 0.45) return i;
  }
  return -1;
}
