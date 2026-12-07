import test from "node:test";
import assert from "node:assert/strict";
import { pickOne } from "../dist/fun.js";

// Batch 1: pick-one — returns one of the options, null when < 2.
test("pick-one: returns one of the options, null when < 2", () => {
  const picked = pickOne("火锅 烧烤 米粉");
  assert.ok(["火锅", "烧烤", "米粉"].includes(picked as string));
  assert.ok(["火锅", "烧烤"].includes(pickOne("火锅，烧烤") as string)); // Chinese comma splits too
  assert.equal(pickOne("火锅"), null);
  assert.equal(pickOne(""), null);
});
