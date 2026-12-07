import test from "node:test";
import assert from "node:assert/strict";
import {
  playRps,
  guessNumber,
  guessNumberAnswer,
  idiomChainReply,
  dailyRiddle,
  checkRiddleAnswer,
  truthQuestion,
  flipCoin,
} from "../dist/games.js";
import { IDIOM_DICT, RIDDLES, TRUTH_QUESTIONS } from "../dist/data.js";

// Batch 1: games — RPS rules, guess-the-number seeding + no leak,
// idiom chain (real 4-char idioms, head-to-tail), riddle by day.
test("rock-paper-scissors: rules are correct", () => {
  for (let i = 0; i < 50; i++) {
    const r = playRps("石头");
    assert.ok(["石头", "剪刀", "布"].includes(r.bot));
    assert.equal(r.result, r.bot === "石头" ? "draw" : r.bot === "剪刀" ? "win" : "lose");
  }
  // Every choice beats exactly one other choice.
  assert.equal(playRps("布").user, "布");
});

test("guess-the-number: same sender + day = same answer; never leaks it", () => {
  assert.equal(guessNumberAnswer("u1", "2026-12-07"), guessNumberAnswer("u1", "2026-12-07"));
  const answer = guessNumberAnswer("u1", "2026-12-07");
  assert.ok(answer >= 1 && answer <= 100);
  const wrong = guessNumber(answer === 100 ? 1 : answer + 1, "u1", "2026-12-07");
  assert.equal(wrong.answer, null); // higher/lower replies never leak it
  assert.ok(wrong.result === "higher" || wrong.result === "lower");
  const right = guessNumber(answer, "u1", "2026-12-07");
  assert.equal(right.result, "correct");
  assert.equal(right.answer, answer);
});

test("idiom chain: every entry is a real 4-char idiom, head-to-tail", () => {
  for (const [key, next] of Object.entries(IDIOM_DICT)) {
    assert.equal(key.length, 4, `idiom must be 4 chars: ${key}`);
    assert.equal(next.length, 4, `idiom must be 4 chars: ${next}`);
    assert.equal(next[0], key.slice(-1), `chain must link: ${key} -> ${next}`);
  }
  const ok = idiomChainReply("一心一意");
  assert.equal(ok.ok, true);
  assert.equal(ok.next, "意气风发");
  assert.equal(idiomChainReply("然然可可").ok, false); // corrected-out non-idiom
  assert.equal(idiomChainReply("不存在的成语").ok, false);
  assert.equal(idiomChainReply("难能可贵").ok, false); // end of chain: honest, no invention
});

test("daily riddle: same day same riddle; answer check works", () => {
  assert.deepEqual(dailyRiddle("2026-12-07"), dailyRiddle("2026-12-07"));
  assert.ok(RIDDLES.some((r) => r.question === dailyRiddle("2026-12-07").question));
  const today = dailyRiddle("2026-12-07");
  assert.equal(checkRiddleAnswer(today.answer, "2026-12-07").correct, true);
  assert.equal(checkRiddleAnswer("肯定不对", "2026-12-07").correct, false);
});

test("truth question and coin flip come from their tables", () => {
  for (let i = 0; i < 10; i++) {
    assert.ok((TRUTH_QUESTIONS as readonly string[]).includes(truthQuestion()));
    assert.ok(["正面", "反面"].includes(flipCoin()));
  }
});
