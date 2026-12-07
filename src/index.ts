import { Type, type Static } from "typebox";
import { defineToolPlugin } from "openclaw/plugin-sdk/tool-plugin";
import {
  coldJoke,
  compliment,
  countdownDays,
  dailySentence,
  dailyWord,
  greetingReply,
  healthTip,
  outfitColor,
  pickOne,
  pomodoroText,
  recommendSong,
  rollDice,
  todayFortune,
  waterLine,
  whatToEat,
} from "./fun.js";
import {
  checkRiddleAnswer,
  dailyRiddle,
  flipCoin,
  guessNumber,
  idiomChainReply,
  playRps,
  truthQuestion,
  type RpsChoice,
} from "./games.js";
import { humanizeReply, isIdentityQuestion, IDENTITY_ANSWER } from "./humanize.js";

/**
 * WeChat Hardened Companion — Batch 1 tools.
 *
 * Batch 1 = pure functions only (games + human-like chat), ported
 * from ~/workspace/wechat-bridge-hardened/features.py. No owner data
 * is touched by any Batch 1 tool, so every tool is chat-safe for
 * non-owners too — the role gate lives in access.ts and is enforced
 * by Batch 2 tools that touch owner data.
 *
 * Entry style: `defineToolPlugin` (not `definePluginEntry` +
 * imperative `api.registerTool`). The tool-plugin form declares
 * tools statically, so `openclaw plugins validate` and ClawHub can
 * read tool metadata without loading runtime code. Tool results are
 * plain JSON objects with a human-readable `text` field plus the
 * structured fields — the agent turns `text` into the reply.
 *
 * This plugin is a companion LAYER on top of the official Tencent
 * WeChat channel plugin (@tencent-weixin/openclaw-weixin). It does
 * NOT implement the iLink protocol and does NOT replace the WeChat
 * channel. The Python ilink.py patches P1–P22 therefore do NOT
 * transfer here — see PORTING-PLAN.md §6.
 *
 * Tool naming: every tool carries the `wechat_` prefix so it cannot
 * collide silently with a core tool (PORTING-PLAN.md §5 risk 3).
 * Every tool name below must also appear in openclaw.plugin.json
 * `contracts.tools`, or OpenClaw cannot discover ownership without
 * eagerly loading the runtime.
 */

const dateParam = Type.Optional(
  Type.String({
    description: 'Shanghai date "YYYY-MM-DD" (defaults to today). Tests pin it.',
    pattern: "^\\d{4}-\\d{2}-\\d{2}$",
  }),
);
const senderParam = Type.Optional(
  Type.String({ description: "Sender id, for per-person seeded results (fortune, guess-the-number)." }),
);

const DiceParams = Type.Object({
  count: Type.Optional(Type.Integer({ minimum: 1, maximum: 5, default: 1 })),
});
const PickParams = Type.Object({
  options: Type.String({ description: "选项，用空格、逗号或顿号隔开，例如“火锅 烧烤 米粉”。" }),
});
const EmptyParams = Type.Object({});
const FortuneParams = Type.Object({ senderId: senderParam, date: dateParam });
const CountdownParams = Type.Object({
  target: Type.String({ description: "目标日期或节日名，例如“2026-12-25”“12月25日”“圣诞节”。" }),
  date: dateParam,
});
const DailyParams = Type.Object({
  kind: Type.Union([
    Type.Literal("sentence"),
    Type.Literal("tip"),
    Type.Literal("word"),
    Type.Literal("outfit"),
    Type.Literal("song"),
    Type.Literal("greeting"),
    Type.Literal("pomodoro"),
    Type.Literal("water"),
  ]),
  mood: Type.Optional(Type.String({ description: "song 的心情：想念/治愈/打气/安静。" })),
  text: Type.Optional(Type.String({ description: "greeting 的原文：早安/早上好/晚安。" })),
  date: dateParam,
});
const GameParams = Type.Object({
  kind: Type.Union([
    Type.Literal("rps"),
    Type.Literal("guess"),
    Type.Literal("riddle"),
    Type.Literal("riddle_guess"),
    Type.Literal("idiom"),
    Type.Literal("truth"),
    Type.Literal("coin"),
  ]),
  choice: Type.Optional(Type.String({ description: "rps 的出拳：石头/剪刀/布。" })),
  value: Type.Optional(Type.String({ description: "guess 的数字、riddle_guess 的谜底、idiom 的成语。" })),
  senderId: senderParam,
  date: dateParam,
});
const HumanizeParams = Type.Object({
  text: Type.String({ description: "要拆分的回复原文。" }),
});

const ConfigSchema = Type.Object({
  ownerId: Type.Optional(Type.String({ description: "The one WeChat user id that is the owner. Everyone else is chat-only." })),
  dataDir: Type.Optional(Type.String({ description: "Directory for stickers, reminders, check-ins and the digest queue." })),
  dndStartHour: Type.Optional(Type.Integer({ description: "DND start hour, Asia/Shanghai wall clock. Default 23." })),
  dndEndHour: Type.Optional(Type.Integer({ description: "DND end hour. Default 7." })),
  digestHour: Type.Optional(Type.Integer({ description: "Daily digest hour. Default 7." })),
  digestMinute: Type.Optional(Type.Integer({ description: "Daily digest minute. Default 30." })),
});

export default defineToolPlugin({
  id: "wechat-hardened",
  name: "WeChat Hardened Companion",
  description:
    "Role isolation, DND + digest, stickers, memes, reminders and chat games for WeChat (companion layer over the official Tencent channel).",
  configSchema: ConfigSchema,
  tools: (tool) => [
    tool({
      name: "wechat_dice",
      label: "掷骰子",
      description: "掷骰子：摇 1-5 个六面骰子，返回每颗的结果。",
      parameters: DiceParams,
      async execute(params: Static<typeof DiceParams>) {
        const dice = rollDice(params.count ?? 1);
        return { text: `🎲 ${dice.join(" ")}`, dice };
      },
    }),
    tool({
      name: "wechat_pick",
      label: "帮我选",
      description: "帮我选：从给出的两个或以上选项里随机选一个（选择困难症用）。选项少于两个时报错并给出用法。",
      parameters: PickParams,
      async execute(params: Static<typeof PickParams>) {
        const picked = pickOne(params.options);
        if (!picked) {
          throw new Error("帮我选的用法：发“帮我选 火锅 烧烤 米粉”，我就帮你选一个（至少两个选项）。");
        }
        return { text: `就选这个吧：${picked}`, picked };
      },
    }),
    tool({
      name: "wechat_eat",
      label: "今天吃什么",
      description: "今天吃什么：从本地菜名单里随机推荐一道。",
      parameters: EmptyParams,
      async execute() {
        const dish = whatToEat();
        return { text: `今天吃这个怎么样：${dish}`, dish };
      },
    }),
    tool({
      name: "wechat_fortune",
      label: "今日运势",
      description: "今日运势：返回一条今日运势。同一人同一天问两次结果一样，不会反复摇。",
      parameters: FortuneParams,
      async execute(params: Static<typeof FortuneParams>) {
        const fortune = todayFortune(params.senderId ?? "", params.date);
        return { text: fortune, fortune };
      },
    }),
    tool({
      name: "wechat_joke",
      label: "讲个冷笑话",
      description: "讲个冷笑话：随机讲一个冷笑话。",
      parameters: EmptyParams,
      async execute() {
        const joke = coldJoke();
        return { text: joke, joke };
      },
    }),
    tool({
      name: "wechat_compliment",
      label: "夸夸我",
      description: "夸夸我：随机夸一句。",
      parameters: EmptyParams,
      async execute() {
        const line = compliment();
        return { text: line, compliment: line };
      },
    }),
    tool({
      name: "wechat_countdown",
      label: "倒计时",
      description:
        "倒计时：算距离某个日期还有几天。只认真实日期（2026-12-25、2026年12月25日、12月25日）和元旦/圣诞节；农历节日、无效日期会报错，绝不编一个日期。",
      parameters: CountdownParams,
      async execute(params: Static<typeof CountdownParams>) {
        const days = countdownDays(params.target, params.date);
        if (days === null) {
          throw new Error(
            "倒计时的用法：发“倒计时 2026-12-25”或“倒计时 圣诞节”。只认真实日期，农历节日我不编。",
          );
        }
        const text =
          days > 0 ? `距离${params.target}还有 ${days} 天。`
          : days === 0 ? `今天就是${params.target}！`
          : `${params.target}已经过去 ${-days} 天了。`;
        return { text, target: params.target, days };
      },
    }),
    tool({
      name: "wechat_daily",
      label: "每日固定内容",
      description:
        "每日固定内容：sentence 每日一句、tip 健康小贴士（通用提醒，不是医疗建议）、word 每日单词（40 个 CET-4 常见词轮换，不是全量词库）、outfit 今日穿搭颜色（按日期定，不看天气）、song 推荐一首歌（只给歌名，不播放；mood 可选 想念/治愈/打气/安静）、greeting 早安/晚安问候、pomodoro 番茄钟方法、water 喝水提醒文案。同一天所有人拿到同一条（song/greeting 除外）。",
      parameters: DailyParams,
      async execute(params: Static<typeof DailyParams>) {
        switch (params.kind) {
          case "sentence": {
            const line = dailySentence(params.date);
            return { text: line, kind: "sentence", line };
          }
          case "tip": {
            const line = healthTip(params.date);
            return {
              text: `${line}（只是通用提醒，不是医疗建议，不舒服请去看医生。）`,
              kind: "tip",
              line,
            };
          }
          case "word": {
            const w = dailyWord(params.date);
            return {
              text: `今日单词：${w.word}\n${w.meaning}\n例句：${w.example}`,
              kind: "word",
              ...w,
            };
          }
          case "outfit": {
            const color = outfitColor(params.date);
            return {
              text: `今日穿搭颜色：${color}（按日期定的小建议，不是按天气算的。）`,
              kind: "outfit",
              color,
            };
          }
          case "song": {
            const song = recommendSong(params.mood);
            if (!song) {
              throw new Error("推荐歌的用法：发“推荐歌”或“推荐歌 治愈”，心情只认 想念/治愈/打气/安静。");
            }
            return {
              text: `推荐一首歌：《${song.title}》——${song.artist}（只推荐歌名，我放不了歌。）`,
              kind: "song",
              ...song,
            };
          }
          case "greeting": {
            const reply = greetingReply(params.text ?? "");
            if (!reply) throw new Error("问候只认 早安/早上好/晚安。");
            return { text: reply, kind: "greeting", reply };
          }
          case "pomodoro":
            return { text: pomodoroText(), kind: "pomodoro" };
          case "water": {
            const line = waterLine();
            return { text: line, kind: "water", line };
          }
          default:
            throw new Error(`未知的每日内容类型：${String((params as { kind: unknown }).kind)}`);
        }
      },
    }),
    tool({
      name: "wechat_game",
      label: "聊天小游戏",
      description:
        "聊天小游戏：rps 石头剪刀布（choice 石头/剪刀/布）、guess 猜数字 1-100（答案按人和当天定，同一人同一天不变；只说大了/小了，猜中才公布答案）、riddle 今日谜语、riddle_guess 猜谜底、idiom 成语接龙（只认本地词库里的真成语，不认识就老实说）、truth 真心话（只出问题，不存答案）、coin 抛硬币。",
      parameters: GameParams,
      async execute(params: Static<typeof GameParams>) {
        switch (params.kind) {
          case "rps": {
            const choice = (params.choice ?? "") as RpsChoice;
            if (!["石头", "剪刀", "布"].includes(choice)) {
              throw new Error("石头剪刀布的用法：发“石头剪刀布 石头”。");
            }
            const r = playRps(choice);
            const verdict = r.result === "win" ? "你赢了！" : r.result === "lose" ? "我赢了！" : "平局，再来一把？";
            return { text: `你出${r.user}，我出${r.bot}。${verdict}`, ...r };
          }
          case "guess": {
            const n = Number(params.value);
            if (!Number.isInteger(n) || n < 1 || n > 100) {
              throw new Error("猜数字的用法：先发“猜数字”开始，再发 1 到 100 之间的数字。");
            }
            const r = guessNumber(n, params.senderId ?? "", params.date);
            const text =
              r.result === "correct"
                ? `猜对了！答案就是 ${r.answer}。`
                : r.result === "higher"
                  ? "大了，往小了猜。"
                  : "小了，往大了猜。";
            return { text, ...r };
          }
          case "riddle": {
            const r = dailyRiddle(params.date);
            return { text: `今日谜语：${r.question}`, question: r.question };
          }
          case "riddle_guess": {
            const r = checkRiddleAnswer(params.value ?? "", params.date);
            return {
              text: r.correct
                ? `答对了！谜底就是“${r.answer}”。`
                : `不对哦，再想想。提示：谜面是“${r.question}”。`,
              ...r,
            };
          }
          case "idiom": {
            const r = idiomChainReply(params.value ?? "");
            return { text: r.note, ...r };
          }
          case "truth": {
            const q = truthQuestion();
            return { text: q, question: q };
          }
          case "coin": {
            const side = flipCoin();
            return { text: `硬币结果：${side}`, side };
          }
          default:
            throw new Error(`未知的游戏类型：${String((params as { kind: unknown }).kind)}`);
        }
      },
    }),
    tool({
      name: "wechat_humanize",
      label: "拆成短气泡",
      description:
        "把一段回复拆成像人聊天一样短气泡：每条最多 300 字，去掉 AI 味套话（“作为 AI”“很高兴为您服务”等），空输入返回空列表。直接问“是不是 AI”且很短时，固定回答身份。",
      parameters: HumanizeParams,
      async execute(params: Static<typeof HumanizeParams>) {
        if (isIdentityQuestion(params.text)) {
          return { text: IDENTITY_ANSWER, bubbles: [IDENTITY_ANSWER] };
        }
        const bubbles = humanizeReply(params.text);
        return { text: bubbles.join("\n"), bubbles };
      },
    }),
  ],
});
