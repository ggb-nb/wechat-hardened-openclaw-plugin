import test from "node:test";
import assert from "node:assert/strict";
import {
  dailySentence,
  healthTip,
  dailyWord,
  outfitColor,
  recommendSong,
  greetingReply,
  pomodoroText,
  waterLine,
} from "../dist/fun.js";
import {
  DAILY_SENTENCES,
  DAILY_WORDS,
  HEALTH_TIPS,
  OUTFIT_COLORS,
  SONG_LIST,
  WATER_LINES,
} from "../dist/data.js";

// Batch 1: daily content — same day = same result; word list is
// 40 words, examples contain the word and no digits (no invented facts).
test("daily sentence / tip / outfit: same day gives the same result", () => {
  assert.equal(dailySentence("2026-12-07"), dailySentence("2026-12-07"));
  assert.equal(healthTip("2026-12-07"), healthTip("2026-12-07"));
  assert.equal(outfitColor("2026-12-07"), outfitColor("2026-12-07"));
  assert.ok((DAILY_SENTENCES as readonly string[]).includes(dailySentence("2026-12-07")));
  assert.ok((HEALTH_TIPS as readonly string[]).includes(healthTip("2026-12-07")));
  assert.ok((OUTFIT_COLORS as readonly string[]).includes(outfitColor("2026-12-07")));
});

test("daily word: 40-word list, same day same word, examples are clean", () => {
  assert.equal(DAILY_WORDS.length, 40);
  assert.equal(dailyWord("2026-12-07").word, dailyWord("2026-12-07").word);
  const seen = new Set(DAILY_WORDS.map((w) => w.word));
  assert.equal(seen.size, 40); // no duplicates
  for (const w of DAILY_WORDS) {
    assert.ok(w.example.toLowerCase().includes(w.word.toLowerCase()), `example must contain the word: ${w.word}`);
    assert.ok(!/\d/.test(w.example), `example must not contain digits (no invented facts): ${w.word}`);
    assert.ok(w.meaning.length > 0 && w.example.length > 0);
  }
});

test("song: mood filter works, unknown mood returns null, titles only", () => {
  const any = recommendSong();
  assert.ok(any !== null && SONG_LIST.some((s) => s.title === any.title));
  const healing = recommendSong("治愈");
  assert.ok(healing !== null && healing.mood === "治愈");
  assert.equal(recommendSong("不存在的心情"), null); // never a made-up song
});

test("greeting / pomodoro / water: fixed honest replies", () => {
  assert.equal(greetingReply("早安"), "早安，今天也要慢慢来，别急。");
  assert.equal(greetingReply("晚安"), "晚安，早点睡，明天见。");
  assert.equal(greetingReply("你好"), null);
  assert.ok(pomodoroText().includes("25 分钟"));
  assert.ok(pomodoroText().includes("不会自动叫你")); // no background timer
  assert.ok((WATER_LINES as readonly string[]).includes(waterLine()));
});
