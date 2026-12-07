/**
 * Batch 1 pure functions — ported from features.py
 * (handle_fun_command / roll_dice / pick_one / today_fortune /
 * countdown_days / daily_sentence / health_tip / daily_word /
 * recommend_song / outfit_color, plus greetings / pomodoro / water).
 *
 * Rules carried over:
 * - Random picks use crypto.randomInt (P9: secrets, not Math.random).
 * - "Same person, same day" results (fortune, daily sentence/tip/
 *   word, outfit colour) are seeded — no re-roll shopping.
 * - Countdown only accepts real dates (YYYY-MM-DD, YYYY年M月D日,
 *   M月D日) and the two fixed presets 元旦 / 圣诞节. Lunar festivals
 *   are never guessed. Invalid input returns null.
 * - Song recommendation returns a title only — no playback.
 * - Pomodoro / water lines are honest text: no background timer.
 */
import { randomInt } from "node:crypto";
import { parseDateString, seededPick, shanghaiDateString } from "./seed.js";
import {
  COLD_JOKES,
  COMPLIMENTS,
  DAILY_SENTENCES,
  DAILY_WORDS,
  EAT_CHOICES,
  FORTUNE_LINES,
  GREETING_REPLIES,
  HEALTH_TIPS,
  OUTFIT_COLORS,
  POMODORO_TEXT,
  SONG_LIST,
  WATER_LINES,
  type DailyWord,
  type Song,
} from "./data.js";

/** '掷骰子' — 1-5 dice, each 1-6. Count is clamped like the Python side. */
export function rollDice(count = 1): number[] {
  const n = Math.max(1, Math.min(Math.trunc(count) || 1, 5));
  return Array.from({ length: n }, () => randomInt(1, 7));
}

/** '帮我选 A B C' — returns null when fewer than 2 options. */
export function pickOne(optionsText: string): string | null {
  const opts = (optionsText ?? "")
    .split(/[，,、\s]+/)
    .map((o) => o.trim())
    .filter(Boolean);
  if (opts.length < 2) return null;
  return opts[randomInt(0, opts.length)];
}

/** '今天吃什么' — one dish from the local list. */
export function whatToEat(): string {
  return EAT_CHOICES[randomInt(0, EAT_CHOICES.length)];
}

/**
 * '今日运势' — one line, deterministic per sender + day.
 * Same person asking twice in one day gets the same answer.
 */
export function todayFortune(senderId = "", date = shanghaiDateString()): string {
  return seededPick(FORTUNE_LINES, `${senderId}|${date}`);
}

/** '讲个冷笑话' */
export function coldJoke(): string {
  return COLD_JOKES[randomInt(0, COLD_JOKES.length)];
}

/** '夸夸我' */
export function compliment(): string {
  return COMPLIMENTS[randomInt(0, COMPLIMENTS.length)];
}

const COUNTDOWN_PRESETS: Readonly<Record<string, [number, number]>> = {
  元旦: [1, 1],
  圣诞节: [12, 25],
};

/**
 * Days from today to target. target: "2026-12-25", "2026年12月25日",
 * "12月25日", or a preset ("元旦"/"圣诞节"). Returns null for
 * anything else (invalid date, lunar festival, free text). Days can
 * be negative (already passed) — the caller says so, it does not
 * hide it. `today` is a "YYYY-MM-DD" Shanghai date (tests pin it).
 */
export function countdownDays(target: string, today = shanghaiDateString()): number | null {
  const now = parseDateString(today);
  if (!now) return null;
  const t = (target ?? "").trim();
  const preset = COUNTDOWN_PRESETS[t];
  if (preset) {
    const [month, day] = preset;
    let d = new Date(Date.UTC(now.getUTCFullYear(), month - 1, day));
    if (d < now) d = new Date(Date.UTC(now.getUTCFullYear() + 1, month - 1, day));
    return Math.round((d.getTime() - now.getTime()) / 86400000);
  }
  const full = /^(\d{4})[-/年](\d{1,2})[-/月](\d{1,2})/.exec(t);
  if (full) {
    const d = new Date(Date.UTC(+full[1], +full[2] - 1, +full[3]));
    if (
      d.getUTCFullYear() !== +full[1] ||
      d.getUTCMonth() !== +full[2] - 1 ||
      d.getUTCDate() !== +full[3]
    ) {
      return null;
    }
    return Math.round((d.getTime() - now.getTime()) / 86400000);
  }
  const short = /^(\d{1,2})[-/月](\d{1,2})/.exec(t);
  if (short) {
    let d = new Date(Date.UTC(now.getUTCFullYear(), +short[1] - 1, +short[2]));
    if (
      d.getUTCMonth() !== +short[1] - 1 ||
      d.getUTCDate() !== +short[2]
    ) {
      return null;
    }
    if (d < now) {
      d = new Date(Date.UTC(now.getUTCFullYear() + 1, +short[1] - 1, +short[2]));
    }
    return Math.round((d.getTime() - now.getTime()) / 86400000);
  }
  return null;
}

/** '每日一句' — one fixed sentence per day, same for everyone. */
export function dailySentence(date = shanghaiDateString()): string {
  return seededPick(DAILY_SENTENCES, `daily-sentence|${date}`);
}

/** '健康小贴士' — one generic tip per day. Not medical advice. */
export function healthTip(date = shanghaiDateString()): string {
  return seededPick(HEALTH_TIPS, `health-tip|${date}`);
}

/** '每日单词' — one fixed word per day from the 40-word list. */
export function dailyWord(date = shanghaiDateString()): DailyWord {
  return seededPick(DAILY_WORDS, `daily-word|${date}`);
}

/** '今日穿搭颜色' — one colour per day. Not weather-based. */
export function outfitColor(date = shanghaiDateString()): string {
  return seededPick(OUTFIT_COLORS, `outfit-color|${date}`);
}

/**
 * '推荐歌' — one song (title + artist). `mood` filters by tag
 * (想念/治愈/打气/安静); unknown mood returns null — the caller
 * replies with usage, never a made-up song. No playback.
 */
export function recommendSong(mood?: string): Song | null {
  const songs = mood ? SONG_LIST.filter((s) => s.mood === mood) : [...SONG_LIST];
  if (songs.length === 0) return null;
  return songs[randomInt(0, songs.length)];
}

/** '早安' / '晚安' — fixed replies, null for anything else. */
export function greetingReply(text: string): string | null {
  return GREETING_REPLIES[(text ?? "").trim()] ?? null;
}

/** '番茄钟' — method only; there is no background timer. */
export function pomodoroText(): string {
  return POMODORO_TEXT;
}

/** '喝水提醒' — a line, only when asked; never pushed proactively. */
export function waterLine(): string {
  return WATER_LINES[randomInt(0, WATER_LINES.length)];
}
