/**
 * Deterministic randomness + Shanghai wall-clock helpers (Batch 1).
 *
 * Port of features.py `_seeded_random()`: Python used
 * `hashlib.sha256(seed).hexdigest()` as a `random.Random` seed. The
 * exact PRNG sequence cannot be reproduced in Node (different
 * algorithm), so this port keeps the *contract* instead of the
 * sequence: same seed text -> same result, every time, in this
 * runtime. Seed format is unchanged ("<kind>|<sender>|<date>" etc.),
 * so the Python and TS sides agree on *what* is seeded, just not on
 * the drawn value.
 *
 * All "today" values are Asia/Shanghai wall-clock dates (the Gateway
 * runs in host timezone — see PORTING-PLAN.md §5). Never use the
 * host-local date.
 */
import { createHash } from "node:crypto";

/** "YYYY-MM-DD" for the given instant in Asia/Shanghai. */
export function shanghaiDateString(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "01";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Parse a "YYYY-MM-DD" date string into a UTC-midnight Date, or null. */
export function parseDateString(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  if (
    d.getUTCFullYear() !== +m[1] ||
    d.getUTCMonth() !== +m[2] - 1 ||
    d.getUTCDate() !== +m[3]
  ) {
    return null; // e.g. 2026-02-30
  }
  return d;
}

/** mulberry32: small deterministic PRNG seeded from a uint32. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic PRNG for one seed text (sha256 -> uint32 seed). */
export function seededRandom(seedText: string): () => number {
  const digest = createHash("sha256").update(seedText, "utf8").digest();
  return mulberry32(digest.readUInt32BE(0));
}

/** Pick one item deterministically for a seed text. */
export function seededPick<T>(items: readonly T[], seedText: string): T {
  const rng = seededRandom(seedText);
  return items[Math.floor(rng() * items.length)];
}

/** Deterministic integer in [min, max] for a seed text. */
export function seededInt(min: number, max: number, seedText: string): number {
  const rng = seededRandom(seedText);
  return min + Math.floor(rng() * (max - min + 1));
}
