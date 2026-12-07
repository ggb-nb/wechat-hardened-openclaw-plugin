import test from "node:test";
import assert from "node:assert/strict";
import { whatToEat } from "../dist/fun.js";
import { EAT_CHOICES } from "../dist/data.js";

// Batch 1: what-to-eat — always a dish from the list.
test("what-to-eat: always a dish from the list", () => {
  for (let i = 0; i < 20; i++) {
    assert.ok((EAT_CHOICES as readonly string[]).includes(whatToEat()));
  }
});
