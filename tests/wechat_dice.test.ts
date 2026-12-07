import test from "node:test";
import assert from "node:assert/strict";
import { rollDice } from "../dist/fun.js";

// Batch 1: dice / pick / eat (pure randomness + membership checks).
test("dice: 1-5 dice, each 1-6", () => {
  for (const n of [1, 3, 5]) {
    const dice = rollDice(n);
    assert.equal(dice.length, n);
    for (const d of dice) assert.ok(d >= 1 && d <= 6, `die out of range: ${d}`);
  }
  assert.equal(rollDice(0).length, 1); // clamped to 1
  assert.equal(rollDice(99).length, 5); // clamped to 5
});
