# WeChat Hardened Companion (OpenClaw plugin) — 0.1.0

> 开源清理（2026-12-07）：只保留技术与插件功能。已删掉个人聊天
> 习惯规则（风格参数、身份回答、梗使用规则）与个人内容（具体课
> 程名、个人角色示例）；`humanize` 现为纯消息分段（按句切、每条
> ≤300 字，不改措辞）。技术功能与测试不变，29 个测试全过。

**Status: Batch 1 done (2026-12-07). 10 tools registered, 29 tests
passing, `openclaw plugins validate` passes. Nothing published,
nothing submitted to ClawHub.** See the porting plan
([PORTING-PLAN.md](sandbox://workspace/wechat-bridge-openclaw-plugin/PORTING-PLAN.md))
for the remaining batches.

## Batch 1 tools (pure functions, no owner data)

| Tool | What it does |
|---|---|
| `wechat_dice` | 掷骰子（1–5 颗） |
| `wechat_pick` | 帮我选（≥2 个选项随机选一个） |
| `wechat_eat` | 今天吃什么 |
| `wechat_fortune` | 今日运势（同人同天同结果） |
| `wechat_joke` | 讲个冷笑话 |
| `wechat_compliment` | 夸夸我 |
| `wechat_countdown` | 倒计时（只认真实日期和元旦/圣诞节） |
| `wechat_daily` | 每日一句 / 健康小贴士 / 每日单词（40 词）/ 穿搭颜色 / 推荐歌 / 早安晚安 / 番茄钟 / 喝水提醒 |
| `wechat_game` | 石头剪刀布 / 猜数字 / 今日谜语 / 猜谜底 / 成语接龙 / 真心话 / 抛硬币 |
| `wechat_humanize` | 把回复拆成短气泡（≤300 字/条，按句分段） |

All Batch 1 tools are chat-safe for non-owners: none of them touches
owner data. Honesty limits from the Python port are kept: countdown
never guesses lunar festivals, song recommendations are titles only
(no playback), the daily word list is 40 CET-4 words (not the full
list), pomodoro has no background timer, and the guess-the-number
answer is only revealed on a correct guess.

## What this is

A port of the hardened WeChat bridge
(`~/workspace/wechat-bridge-hardened/`, Python, 290 audit items,
133 tests, patches P1–P22) into an OpenClaw **code plugin**
(TypeScript, runs in-process in the Gateway).

**It is a companion layer, not a WeChat channel.** The actual WeChat
connection stays with the official Tencent plugin
`@tencent-weixin/openclaw-weixin` (official iLink channel, QR scan
in WeChat → Settings → Plugins → ClawBot). This plugin adds on top
of it: role isolation, DND + 07:30 digest, stickers, meme lookup,
reminders and chat games.

## Plugin shape (verified against OpenClaw docs, 2026-12-07)

- **Two manifests, both required**: `package.json` (`openclaw`
  field: `extensions`, `compat.pluginApi`, `compat.minGatewayVersion`,
  `build.openclawVersion`) AND `openclaw.plugin.json` (`id`,
  `configSchema` — required even when empty — `contracts.tools`,
  `skills`).
- Entry: `src/index.ts` via `definePluginEntry` from
  `openclaw/plugin-sdk/plugin-entry` (the root barrel
  `openclaw/plugin-sdk` is deprecated — use focused subpaths).
- Published packages must ship **built JavaScript**;
  `runtimeExtensions` points at `./dist/index.js`.
- Tools: every tool must be listed in `contracts.tools`; tool-name
  conflicts with core tools are silently skipped.
- Requirements: Node 24.16+ / 26.1+, TypeScript ESM.
- Plugin API pinned: `pluginApi >=2026.10.4`,
  `minGatewayVersion 2026.10.4`, build against OpenClaw 2026.12.4
  (the version installed on this machine). Re-validate with
  `openclaw plugins validate --root .` before any publish.
- Security: plugins run **in-process with Gateway privileges, not
  sandboxed**. Pin `plugins.allow`, inspect before enabling, and
  require `--accept-capabilities` for local/unverified sources.
  Conversation hooks are opt-in
  (`entries.<id>.hooks.allowConversationAccess`).

## Layout

```
package.json                 # manifest 1 of 2 (openclaw field)
openclaw.plugin.json         # manifest 2 of 2 (id, configSchema, contracts)
src/index.ts                 # defineToolPlugin entry (Batch 1: 10 tools)
src/access.ts                # role gate (owner / other, REFUSAL)
src/dnd.ts                   # DND window, pure function
src/seed.ts                  # sha256-seeded PRNG + Shanghai wall clock
src/data.ts                  # word/song/riddle/idiom tables (Batch 1)
src/fun.ts                   # dice/pick/eat/fortune/countdown/daily
src/games.ts                 # rps/guess/idiom/riddle/truth/coin
src/humanize.ts              # bubble splitting + identity answer
skills/wechat-hardened/SKILL.md   # agent-facing behaviour (roles, DND, memes, stickers)
tests/wechat_*.test.ts       # one test file per tool + metadata + runtime smoke
data/                        # runtime data dir (stickers, reminders, digest queue) — empty, gitignored in real use
PORTING-PLAN.md              # feature inventory, portability table, batches
```

## Config (`openclaw.plugin.json` → `plugins.entries.wechat-hardened.config`)

| Key | Default | Meaning |
|---|---|---|
| `ownerId` | — (required) | The one WeChat id that is the owner |
| `dataDir` | `./data` | Stickers / reminders / check-ins / digest queue |
| `dndStartHour` / `dndEndHour` | 23 / 7 | DND window, Asia/Shanghai wall clock |
| `digestHour` / `digestMinute` | 7 / 30 | Daily digest time |

Secrets: plugins declare no secrets in the manifest. Session keys
use SecretRefs or `${ENV_VAR}` — never a plaintext config value.

## Dev commands

```bash
npm test                                   # build (tsc) + node --test tests/
npx tsc -p tsconfig.json                   # build to dist/
openclaw plugins build --entry ./dist/index.js   # regenerate manifest metadata (run after adding tools)
openclaw plugins validate --root .         # manifest + compat check
openclaw plugins install --link . --force  # local dev install (Gateway restart needed)
clawhub package publish . --family code-plugin --dry-run   # LATER, not now
```

Dev notes (2026-12-07, this sandbox):
- `npm install` fails here with `EPERM chown` (the sandbox blocks
  chown during reify, triggered by the auto-installed `openclaw` peer
  dep pulling `node-edge-tts`). Workaround used: `npm pack typebox`
  + `npm pack typescript`, extract the tarballs into `node_modules/`
  by hand, and symlink `node_modules/openclaw` to the global install
  (`/usr/lib/node_modules/openclaw`). `node_modules/` is gitignored.
- Tests import the **built** `dist/` output, not `src/` — Node's
  type stripping does not resolve `.js` import specifiers to `.ts`
  source files, so `npm test` always builds first.
- Entry style is `defineToolPlugin` (static tool declarations), not
  `definePluginEntry` + imperative `api.registerTool`: only the
  static form exposes tool metadata for `validate` / ClawHub.
  Tool `execute()` returns plain JSON `{ text, ...fields }`; the
  runtime wraps it into `{ content, details }`.
- Manifest `categories` is exactly one slug: `channels` (the old
  `["messaging", "other"]` was rejected by validate; `messaging` is
  not a catalog category).
- Seeded randomness (fortune, daily word/sentence, riddle, outfit,
  guess-the-number) keeps the Python *contract* — same seed text →
  same result — but not the exact sequence: Python used
  `random.Random(sha256-int)` and Node uses sha256 → mulberry32.
  Seed formats are unchanged.

## What is NOT here yet

- Batch 2+ (permissions layer, persistence, stickers, lookups,
  startup self-check) — see PORTING-PLAN.md §3.
- No WeChat transport code — deliberately. The transport is the
  official Tencent channel plugin.
- No P1–P22 ilink patches — they patch Python `ilink.py` text and
  have no equivalent in a TypeScript OpenClaw plugin (see
  PORTING-PLAN.md §6).
- No submission to ClawHub, no Verified application. Those come
  after Batch 6 and `clawhub package publish --dry-run` passes.
