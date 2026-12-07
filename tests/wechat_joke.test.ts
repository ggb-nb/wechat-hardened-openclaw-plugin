import test from "node:test";
import assert from "node:assert/strict";
import { coldJoke } from "../dist/fun.js";
import { COLD_JOKES } from "../dist/data.js";

// Batch 1: cold joke — always from the table.
test("cold joke comes from the table", () => {
  for (let i = 0; i < 10; i++) {
    assert.ok((COLD_JOKES as readonly string[]).includes(coldJoke()));
  }
});
