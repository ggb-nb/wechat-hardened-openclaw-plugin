import test from "node:test";
import assert from "node:assert/strict";
import entry from "../dist/index.js";

// Batch 1: runtime smoke test — drive the entry's register() with a
// fake api, capture the 10 tools, and actually call each execute().
// The pure-function tests cover the logic; this covers the thin
// wrapper layer (param names, switch fallthrough, error paths).
function captureTools() {
  const captured = new Map<string, { execute: (id: string, params: unknown) => Promise<unknown> }>();
  const api = {
    logger: { info() {}, warn() {}, error() {}, debug() {} },
    registerTool(tool: { name: string; execute: (id: string, params: unknown) => Promise<unknown> }) {
      captured.set(tool.name, tool);
    },
  };
  (entry as unknown as { register: (api: unknown) => void }).register(api);
  return captured;
}

test("runtime: all 10 tools register and execute", async () => {
  const tools = captureTools();
  assert.equal(tools.size, 10);

  const run = async (name: string, params: unknown) => {
    const r = (await tools.get(name)!.execute("t1", params)) as { details: Record<string, unknown> };
    return r.details;
  };
  const dice = (await run("wechat_dice", { count: 2 })) as unknown as { dice: number[] };
  assert.equal(dice.dice.length, 2);

  const pick = (await run("wechat_pick", { options: "火锅 烧烤" })) as { picked: string };
  assert.ok(["火锅", "烧烤"].includes(pick.picked));
  await assert.rejects(() => run("wechat_pick", { options: "火锅" }), /至少两个选项/);

  const eat = (await run("wechat_eat", {})) as { dish: string };
  assert.ok(eat.dish.length > 0);

  const fortune = (await run("wechat_fortune", { senderId: "u1", date: "2026-12-07" })) as {
    fortune: string;
  };
  assert.ok(fortune.fortune.startsWith("宜："));

  assert.ok(((await run("wechat_joke", {})) as { joke: string }).joke.length > 0);
  assert.ok(((await run("wechat_compliment", {})) as { compliment: string }).compliment.length > 0);

  const cd = (await run("wechat_countdown", { target: "圣诞节", date: "2026-12-07" })) as {
    days: number;
  };
  assert.equal(cd.days, 18);
  await assert.rejects(() => run("wechat_countdown", { target: "春节" }), /农历节日/);

  const word = (await run("wechat_daily", { kind: "word", date: "2026-12-07" })) as {
    word: string;
  };
  assert.ok(word.word.length > 0);
  const song = (await run("wechat_daily", { kind: "song", mood: "治愈" })) as { title: string };
  assert.ok(song.title.length > 0);
  await assert.rejects(() => run("wechat_daily", { kind: "song", mood: "不存在" }), /心情只认/);

  const rps = (await run("wechat_game", { kind: "rps", choice: "石头" })) as {
    result: string;
  };
  assert.ok(["win", "lose", "draw"].includes(rps.result));
  const riddle = (await run("wechat_game", { kind: "riddle", date: "2026-12-07" })) as {
    question: string;
  };
  assert.ok(riddle.question.length > 0);
  const coin = (await run("wechat_game", { kind: "coin" })) as { side: string };
  assert.ok(["正面", "反面"].includes(coin.side));

  const human = (await run("wechat_humanize", { text: "你是AI吗" })) as { bubbles: string[] };
  assert.deepEqual(human.bubbles, ["你是AI吗"]); // split only, no identity answer
  const split = (await run("wechat_humanize", { text: "第一句。第二句。" })) as {
    bubbles: string[];
  };
  assert.ok(split.bubbles.length >= 1);
  for (const b of split.bubbles) assert.ok(b.length <= 300);
});
