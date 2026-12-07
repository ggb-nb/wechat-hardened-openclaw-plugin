import test from "node:test";
import assert from "node:assert/strict";
import { countdownDays } from "../dist/fun.js";

// Batch 1: countdown — real dates only, presets, invalid input -> null.
test("countdown: full dates and presets", () => {
  assert.equal(countdownDays("2026-12-25", "2026-12-07"), 18);
  assert.equal(countdownDays("2026年12月25日", "2026-12-07"), 18);
  assert.equal(countdownDays("圣诞节", "2026-12-07"), 18);
  assert.equal(countdownDays("元旦", "2026-12-07"), 25); // 2027-01-01
  assert.equal(countdownDays("12月25日", "2026-12-07"), 18);
  assert.equal(countdownDays("12月25日", "2026-12-26"), 364); // passed this year -> next year
  assert.equal(countdownDays("2026-12-07", "2026-12-07"), 0); // today
  assert.equal(countdownDays("2026-12-01", "2026-12-07"), -6); // already passed
});

test("countdown: invalid input returns null, never a guessed date", () => {
  assert.equal(countdownDays("春节", "2026-12-07"), null); // lunar, never guessed
  assert.equal(countdownDays("2026-02-30", "2026-12-07"), null); // no such day
  assert.equal(countdownDays("明天", "2026-12-07"), null);
  assert.equal(countdownDays("", "2026-12-07"), null);
  assert.equal(countdownDays("13月40日", "2026-12-07"), null);
});
