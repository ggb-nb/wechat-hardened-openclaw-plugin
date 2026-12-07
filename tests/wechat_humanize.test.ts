import test from "node:test";
import assert from "node:assert/strict";
import { humanizeReply, MAX_BUBBLE_CHARS } from "../dist/humanize.js";

// Batch 1: humanize — bubble cap, empty input, code fences.
// Splitting only: wording is kept verbatim, no identity answer.
test("humanize: splits into short bubbles, never drops content", () => {
  const text = "第一句。第二句！第三句？第四句；第五句。";
  const bubbles = humanizeReply(text);
  assert.ok(bubbles.length >= 1);
  for (const b of bubbles) assert.ok(b.length <= MAX_BUBBLE_CHARS);
  assert.equal(bubbles.join(""), text.replace(/\s/g, ""), "content must survive splitting");
});

test("humanize: long text is capped per bubble, not merged into one", () => {
  const long = "这是一个很长的句子。".repeat(60);
  const bubbles = humanizeReply(long);
  assert.ok(bubbles.length > 1);
  for (const b of bubbles) assert.ok(b.length <= MAX_BUBBLE_CHARS);
  assert.equal(bubbles.join(""), long);
});

test("humanize: keeps wording verbatim, drops orphan punctuation", () => {
  const bubbles = humanizeReply("我来回答你。希望对你有帮助。");
  assert.ok(bubbles.join("").includes("我来回答你"));
  assert.ok(!bubbles.some((b) => b === "。"));
});

test("humanize: empty input returns [] (never a fake acknowledgement)", () => {
  assert.deepEqual(humanizeReply(""), []);
  assert.deepEqual(humanizeReply("   "), []);
});

test("humanize: code fences stay valid in every bubble", () => {
  const code = "看这段代码：\n```ts\n" + "const a = 1;\n".repeat(40) + "```\n就这些。";
  const bubbles = humanizeReply(code);
  for (const b of bubbles) {
    assert.ok(b.length <= MAX_BUBBLE_CHARS);
    if (b.includes("```")) {
      assert.equal((b.match(/```/g) ?? []).length, 2, "every fenced bubble must open and close");
    }
  }
  assert.ok(bubbles.join("").includes("const a = 1;"));
});

test("humanize: identity questions are split, not replaced", () => {
  assert.deepEqual(humanizeReply("你是AI吗"), ["你是AI吗"]);
});
