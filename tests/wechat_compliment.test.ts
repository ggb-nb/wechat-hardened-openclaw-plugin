import test from "node:test";
import assert from "node:assert/strict";
import { compliment } from "../dist/fun.js";
import { COMPLIMENTS } from "../dist/data.js";

// Batch 1: compliment — always from the table.
test("compliment comes from the table", () => {
  for (let i = 0; i < 10; i++) {
    assert.ok((COMPLIMENTS as readonly string[]).includes(compliment()));
  }
});
