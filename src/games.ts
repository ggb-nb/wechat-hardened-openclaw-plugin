/**
 * Batch 1 games — ported from features.py
 * (play_rps / guess_number / idiom_chain_reply / daily_riddle /
 * truth_question / flip_coin).
 *
 * Rules carried over:
 * - Rock-paper-scissors: pure local randomness, no state.
 * - Guess-the-number: the answer is seeded by sender + day
 *   (same person, same day, same answer — no stored state).
 *   The answer is ONLY revealed on a correct guess; a
 *   higher/lower reply never leaks it. Callers MUST pass the real
 *   sender id; an empty sender id means everyone shares one answer.
 * - Idiom chain: only idioms in the local table. Unknown idiom or
 *   end of chain returns ok:false — never invent an idiom.
 * - Daily riddle: one fixed riddle per day, same for everyone, so
 *   "谜底 X" can be checked without stored state.
 * - Truth questions only ask — answers are never stored or repeated.
 * - Coin flip: pure local randomness.
 */
import { randomInt } from "node:crypto";
import { seededInt, seededPick, shanghaiDateString } from "./seed.js";
import { IDIOM_DICT, RIDDLES, TRUTH_QUESTIONS, type Riddle } from "./data.js";

export type RpsChoice = "石头" | "剪刀" | "布";
const RPS_CHOICES: readonly RpsChoice[] = ["石头", "剪刀", "布"];
const RPS_BEATS: Readonly<Record<RpsChoice, RpsChoice>> = {
  石头: "剪刀",
  剪刀: "布",
  布: "石头",
};

export interface RpsResult {
  user: RpsChoice;
  bot: RpsChoice;
  result: "win" | "lose" | "draw";
}

export function playRps(userChoice: RpsChoice): RpsResult {
  const bot = RPS_CHOICES[randomInt(0, RPS_CHOICES.length)];
  const result = userChoice === bot ? "draw" : RPS_BEATS[userChoice] === bot ? "win" : "lose";
  return { user: userChoice, bot, result };
}

/** The hidden number for today (1-100), seeded by sender + day. */
export function guessNumberAnswer(senderId = "", date = shanghaiDateString()): number {
  return seededInt(1, 100, `guess-number|${senderId}|${date}`);
}

export interface GuessResult {
  guess: number;
  result: "correct" | "higher" | "lower";
  /** Only set on a correct guess — never leaked otherwise. */
  answer: number | null;
}

export function guessNumber(
  guess: number,
  senderId = "",
  date = shanghaiDateString(),
): GuessResult {
  const answer = guessNumberAnswer(senderId, date);
  if (guess === answer) return { guess, result: "correct", answer };
  return { guess, result: guess < answer ? "higher" : "lower", answer: null };
}

export interface IdiomChainResult {
  ok: boolean;
  next: string | null;
  note: string;
}

/** Idiom chain: user offers one idiom, we answer with the next. */
export function idiomChainReply(userIdiom: string): IdiomChainResult {
  const idiom = (userIdiom ?? "").trim();
  const next = IDIOM_DICT[idiom];
  if (!next) {
    return {
      ok: false,
      next: null,
      note: "这个成语我不认识，或者它不在我的词库里，换一个常见的试试。",
    };
  }
  return {
    ok: true,
    next,
    note: `你出了“${idiom}”，我接“${next}”，轮到你接“${next.slice(-1)}”开头的了。`,
  };
}

/** Today's riddle (same for everyone that day). */
export function dailyRiddle(date = shanghaiDateString()): Riddle {
  return seededPick(RIDDLES, `daily-riddle|${date}`);
}

/** Check a riddle answer against today's riddle. */
export function checkRiddleAnswer(guess: string, date = shanghaiDateString()): {
  correct: boolean;
  answer: string;
  question: string;
} {
  const riddle = dailyRiddle(date);
  return {
    correct: (guess ?? "").trim() === riddle.answer,
    answer: riddle.answer,
    question: riddle.question,
  };
}

/** One truth question (random each time). Only asks — never stores. */
export function truthQuestion(): string {
  return TRUTH_QUESTIONS[randomInt(0, TRUTH_QUESTIONS.length)];
}

/** Coin flip: 正面 or 反面. */
export function flipCoin(): "正面" | "反面" {
  return randomInt(0, 2) === 0 ? "正面" : "反面";
}
