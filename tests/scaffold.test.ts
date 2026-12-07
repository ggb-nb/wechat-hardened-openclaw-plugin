import test from "node:test";
import assert from "node:assert/strict";
import { REFUSAL, classifySender, requireOwner } from "../dist/access.js";
import { isDndNow } from "../dist/dnd.js";

// Scaffold smoke tests (Batch 0). Each later batch adds its own
// test file; the bar is the same as the Python suite: a feature is
// only "done" when its tests pass.
test("non-owner is refused, owner passes", () => {
  assert.equal(classifySender("u1", "u1"), "owner");
  assert.equal(classifySender("u2", "u1"), "other");
  assert.equal(classifySender("", "u1"), "other"); // fail closed
  assert.equal(classifySender("u1", ""), "other"); // fail closed
  assert.throws(() => requireOwner("other"), new RegExp(REFUSAL));
  requireOwner("owner");
});

test("DND window is 23:00-07:00 wall clock", () => {
  const at = (h: number) => new Date(2026, 11, 7, h, 0, 0);
  assert.equal(isDndNow(at(23)), true);
  assert.equal(isDndNow(at(3)), true);
  assert.equal(isDndNow(at(7)), false);
  assert.equal(isDndNow(at(12)), false);
  assert.equal(isDndNow(at(22)), false);
});
