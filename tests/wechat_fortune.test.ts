import test from "node:test";
import assert from "node:assert/strict";
import { todayFortune } from "../dist/fun.js";
import { FORTUNE_LINES } from "../dist/data.js";

// Batch 1: fortune (seeded, same person + same day = same result),
// cold jokes and compliments (membership checks).
test("fortune: same sender + same day gives the same line", () => {
  const a = todayFortune("u1", "2026-12-07");
  const b = todayFortune("u1", "2026-12-07");
  assert.equal(a, b);
  assert.ok((FORTUNE_LINES as readonly string[]).includes(a));
});

test("fortune: different sender or different day may differ", () => {
  // Not a hard inequality (two seeds could land on the same line by
  // chance) — just check both answers are valid fortune lines.
  for (const [s, d] of [["u1", "2026-12-07"], ["u2", "2026-12-07"], ["u1", "2026-12-08"]] as const) {
    assert.ok((FORTUNE_LINES as readonly string[]).includes(todayFortune(s, d)));
  }
});
