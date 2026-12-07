# 移植计划：Python 加固版 → OpenClaw 代码插件

来源：`~/workspace/wechat-bridge-hardened/`（Python，features.py
1914 行、access_control.py 1130 行、session_crypto.py 335 行，
290 项审计、133 个测试、补丁 P1–P22）→
`~/workspace/wechat-bridge-openclaw-plugin/`（TypeScript，OpenClaw
code plugin，Node ≥24.16，pluginApi ≥2026.10.4）。

**先说清定位，避免做错方向：这个插件不是微信通道。**
微信收发继续走官方腾讯插件 `@tencent-weixin/openclaw-weixin`
（官方 iLink 通道）。本插件是叠在它上面的**伴生层**：权限隔离、
DND/摘要、表情包、查梗、提醒、聊天游戏。凡是 Python 版里直接
碰 `ilink.py` 收发、轮询、上传下载的代码，在这里都没有对应物，
不能“移植”，只能删掉、改由官方通道承担。

## 1. 插件形态（已核对的官方事实，2026-12-07）

- 双清单缺一不可：`package.json` 的 `openclaw` 字段
  （`extensions`、`compat.pluginApi`、`compat.minGatewayVersion`、
  `build.openclawVersion` / `pluginSdkVersion`）+ `openclaw.plugin.json`
  （`id`、`configSchema` 即使为空也必填、`contracts.tools`、
  `skills`）。来源：ClawHub 文档 `docs/tools/clawhub.md` 与
  clawdocs.org Plugin System 页。
- 入口：`src/index.ts`，`definePluginEntry`，从
  `openclaw/plugin-sdk/plugin-entry` 导入（根 barrel 已废弃）。
- 发布件必须是**编译后的 JS**，`runtimeExtensions` 指 `./dist/index.js`。
- 每个注册的工具必须列进 `contracts.tools`；与核心工具重名会被
  静默跳过，只在 `openclaw plugins inspect` 里能看到。
- 插件在 Gateway 进程内运行，**无沙箱**，拥有 Gateway 的全部权限。
  控制手段是：加载前检查源码、pin `plugins.allow`、能力审批
  `--accept-capabilities`、ClawHub 安全审计。会话钩子默认看不到
  对话原文，需 `hooks.allowConversationAccess: true` 才行。
- 安装/更新/卸载后要重启 Gateway；开发期用
  `openclaw plugins install --link . --force` + `reload`。
- 发布：`clawhub package publish . --family code-plugin`
  （先 `--dry-run`）；GitHub 账号需注册满 1 周；每次发布生成新
  semver，保留版本历史；上传后自动扫描（VirusTotal、多引擎、
  静态分析、权限审计、依赖检查、沙箱试运行），全量约 24 小时。
- 信任分级：Official 只给 OpenClaw 核心团队；Verified 需人工审核
  （安全、质量、文档、维护），文档称 3–5 个工作日，但社区代码
  插件的受审核路径目前没有公开成功先例（ClawHub issue #1301、
  RFC #2272 仍 open）；Community 是只过自动扫描的默认级别。
  **接受上限：最多 Verified，拿不到 Official。**

## 2. 功能清单与移植难度

图例：✅ 直接移植（纯逻辑，无 ilink/进程依赖）｜🔄 需要改写
（逻辑可留，I/O、存储或调用方要换）｜❌ 不能移植（原因见备注）

### 2.1 权限与安全（access_control.py，1130 行）

| 功能 | 结论 | 备注 |
|---|---|---|
| `classify_sender`（owner/other 二分） | ✅ | 纯比较；脚手架 `src/access.ts` 已含 |
| `REFUSAL` 固定拒绝句 | ✅ | 已含 |
| `redact_for_non_owner`（遮手机号/邮箱/学号/证件号） | ✅ | 纯正则；注意 TS 正则与 Python `re` 的细微差异，逐条测 |
| `handle_for_role` / `can_use_command` / `PRIVILEGED_COMMANDS` | ✅ | 纯分发表；工具名改成 OpenClaw 工具名 |
| `RateLimiter`（主人 30 条/分、他人 10 条/分） | 🔄 | 逻辑照搬；Python 用文件锁 + 内存，TS 版用 Gateway 进程内内存 + 持久化文件（进程重启丢计数可接受，写进计划） |
| 审批流 `record/decide/consume_approval` | 🔄 | 逻辑照搬；存储从 JSON 文件 + fcntl 锁 → `fs/promises` 原子写盘（rename）+ 单进程内互斥；Gateway 是单进程，锁需求比 Python 版低 |
| 绑定二次确认 `record/confirm_pending_binding` | 🔄 | 逻辑照搬；但“绑定”本身在官方通道里由 pairing 负责，本插件只保留“主聊天二次确认”这一层 |
| `validate_send_path`（发送路径白名单） | 🔄 | 逻辑照搬；路径基目录改成插件 `dataDir`；仍要防 `..` 与符号链接逃逸 |
| `revoke_sender` / `prune_*` | ✅ | 纯 JSON 操作 |
| `growth_note` / `append_correction` | ✅ | 纯文本 |
| 会话加密 `session_crypto.py`（Fernet） | 🔄 | Python Fernet → Node `crypto` AES-256-GCM + 随机 IV；密钥来源改成 SecretRef / `${ENV_VAR}`；**不要**把 Python 的 Fernet 密钥格式硬搬过来 |
| `verify_hardening.py` 运行时自检 | ❌ | 它自检的是打过补丁的 `ilink.py` 文本；这里没有 `ilink.py`。替代品：Batch 6 的启动自检（清单见 §6） |
| `apply_hardening.py` P1–P22 | ❌ | 逐行打补丁的对象是 Python `ilink.py`；TS 插件里不存在。每个补丁的**意图**见 §6 的对照表，能转成配置/代码的转，不能转的注明 |

### 2.2 聊天与人味（features.py 前半）

| 功能 | 结论 | 备注 |
|---|---|---|
| `humanize_reply`（拆气泡、禁 AI 味短语、≤300 字/条） | ✅ | 纯字符串处理；中文分句正则要逐条测 |
| `is_identity_question` / 身份回答 | ✅ | 纯文本 |
| `media_failure_reply` / 语音视频诚实回复 | ✅ | 纯文本；语音仍是只收 `.silk`、不转文字 |
| `voice_message_gate`（非主人语音不进 LLM） | 🔄 | 逻辑照搬；触发点改成官方通道的消息钩子（需 `allowConversationAccess`） |
| `can_send`（语音禁发） | ✅ | 常量表 |
| `touch_lease`（hook 租约续期） | ❌ | Muse hook 专属机制；OpenClaw 没有等价物，删掉 |

### 2.3 表情包

| 功能 | 结论 | 备注 |
|---|---|---|
| `list/find/validate_sticker_path`、`sticker_reply`、`sticker_ilink_args` | 🔄 | 查找/校验逻辑照搬；发送从 `ilink.py send-image` 改成经官方通道发图片（Gateway 的消息发送工具）；`data/stickers/` 目录保留 |
| 限制（诚实说明） | 保留 | 无原生表情类型、付费表情发不了、GIF 动效未验证、收到的表情不自动入库——这些限制是通道定的，换插件形态也不变 |

### 2.4 查梗与联网查找

| 功能 | 结论 | 备注 |
|---|---|---|
| `parse_meme_query` / `meme_reply`（查梗/接梗） | 🔄 | 解析逻辑照搬；“上网查”这一步在 OpenClaw 里由 agent 自己用搜索工具做，插件只返回 `{kind:"lookup", term}` 意图，或直接写进 SKILL.md 让 agent 按流程查 |
| 天气 / 查词 / 翻译 / 历史上的今天 / 新闻（lookup 类） | 🔄 | 同上：解析照搬，执行交给 agent 的搜索工具；插件绝不编数据。Batch 5 统一做成 SKILL.md 流程 + 一个 `lookup` 工具 |
| 每日一句 / 健康小贴士（按日期定） | ✅ | 纯函数；词库照搬 |

### 2.5 好玩实用（纯函数，最容易的一批）

| 功能 | 结论 | 备注 |
|---|---|---|
| 掷骰子、帮我选、今天吃什么、抛硬币、石头剪刀布 | ✅ | 纯随机；用 `crypto.randomInt` 代替 Python `random`（密码学随机更好） |
| 今日运势（同人同天同结果） | ✅ | `hashlib.sha256` → Node `crypto.createHash("sha256")`，种子格式不变 |
| 冷笑话、夸夸我、早安/晚安 | ✅ | 常量表照搬 |
| 倒计时（只认真实日期，元旦/圣诞） | ✅ | 日期解析照搬；农历节日不编 |
| 成语接龙（本地词库） | ✅ | 词库照搬；测试须强制每词 4 字真成语、首尾相接（Python 版曾误写两个非成语，已删，移植时用修正后的词库） |
| 猜谜（每天固定一题） | ✅ | 纯函数 |
| 猜数字（按人+当天定答案） | ✅ | 纯函数；`sender_id` 必须传真实值，传空则所有人共用答案 |
| 真心话（只出问题） | ✅ | 纯函数 |
| 今日穿搭颜色（按日期定） | ✅ | 纯函数；不看天气 |
| 番茄钟（只给方法） | ✅ | 纯文本；没有后台计时器，不假装到点会叫 |
| 喝水提醒（被问才回） | ✅ | 纯文本；从不主动推 |

### 2.6 持久化功能（带文件的）

| 功能 | 结论 | 备注 |
|---|---|---|
| 学习打卡（仅主人，连续天数） | 🔄 | 逻辑照搬；存储 `data/study_checkins.json` 0600 原子写盘；Python 的 fcntl 锁 → 单进程内互斥 + 原子 rename |
| 每日单词（40 词轮换） | ✅ | 词库照搬；例句只用通用句式，不含需查证的事实 |
| 推荐歌（本地小歌单） | ✅ | 常量表；只推荐歌名，不播放 |
| 生日提醒（仅主人，手动写 JSON） | 🔄 | 逻辑照搬；文件位置改 `dataDir` |
| 倒数日（仅主人，手动写 JSON） | 🔄 | 同上 |
| 提醒（`提醒我/我的提醒/取消提醒`） | 🔄 | 解析 + 存储逻辑照搬；**关键限制不变**：没有后台定时器，到点由轮询检查后推送；DND 时间只攒进摘要。OpenClaw 里轮询改成 Gateway cron / 定时任务触发工具调用 |
| DND 队列 `queue/drain/consume_digest_queue` | 🔄 | 逻辑照搬；损坏文件移走备份、不静默清掉；存储改 `dataDir` |
| 07:30 摘要 `build_digest` | ✅ | 纯函数；触发改成 OpenClaw cron |
| `load_digest_sections`（36h 过期拒绝） | ✅ | 纯函数 |

### 2.7 快捷指令与未接通项

| 功能 | 结论 | 备注 |
|---|---|---|
| `帮助` / `今日待办`（已通的两条） | 🔄 | `帮助`照搬；`今日待办`读 `data/todo_today.txt`（带日期、过期不返回）照搬 |
| 学习通进度 / 东南亚 / 查作业 / 考试倒计时 / 状态（未接通） | ❌ | Python 版就是“未接通”占位；移植时不搬占位，改成 SKILL.md 里写明“在主聊天问”，或等有真实数据源再做成工具 |
| 订阅 / 取消订阅 / 安装更新 | ❌ | 走上游 ilink 命令；官方通道下无对应物，删掉 |

### 2.8 驱动与钩子（Muse 专属，全部不移植）

| 功能 | 结论 | 备注 |
|---|---|---|
| `hook_hardening.py`、Muse hook 驱动、`daemon.py` | ❌ | Muse hook / daemon 机制；OpenClaw 用 Gateway hooks（`api.on(...)`）与 cron 替代，见 Batch 6 |
| `upgrade_porting.py` / `UPGRADE.md` | ❌ | 上游 ilink 出新版时的移植工具；官方通道由腾讯维护更新，本插件只需跟进 `pluginApi` 兼容性 |

## 3. 分批计划

**每批的完成标准（硬性）：** 该批所有工具名列进
`contracts.tools`；每个工具一个测试文件；`npm test` 全过；
`npx tsc -p tsconfig.json` 通过；`openclaw plugins validate --root .`
通过；README 与 SKILL.md 同步更新。达不到就回滚该批，不带病
往下走。

| 批 | 内容 | 工具（暂定名，需在落地时核对重名） | 预计工作量 |
|---|---|---|---|
| **Batch 0（本轮，已完成）** | 脚手架：双清单、入口骨架、access/dnd 纯函数、SKILL.md、测试骨架、本计划 | —（无工具） | — |
| **Batch 1 ✅ DONE 2026-12-07** | 纯函数游戏 + 人味：掷骰子、帮我选、今天吃什么、抛硬币、石头剪刀布、今日运势、冷笑话、夸夸我、早安/晚安、倒计时、每日一句、成语接龙、猜谜、猜数字、真心话、今日穿搭颜色、番茄钟、喝水提醒 + `humanize_reply` + 身份问答 | 10 个工具（每类一个，见下） | 1–2 天 |
| **Batch 2** | 权限层：`classify_sender`、`redact_for_non_owner`、限流、审批流、绑定二次确认、发送路径校验 | `wechat_access_check`（供其他工具调用的内部函数，不一定注册为工具）+ `before_tool_call` 钩子做审批拦截 | 2–3 天 |
| **Batch 3** | 持久化：学习打卡、每日单词、推荐歌、生日提醒、倒数日、提醒、DND 队列、07:30 摘要、`今日待办` | `wechat_remind`、`wechat_checkin`、`wechat_digest` | 3–4 天 |
| **Batch 4** | 表情包：查找/校验/发送（经官方通道发图片）+ 词库数据文件（成语、单词、冷笑话、每日一句） | `wechat_sticker` | 1–2 天 |
| **Batch 5** | 查找类：查梗/天气/查词/翻译/历史上的今天/新闻 → 统一成 SKILL.md 流程 + 一个 `wechat_lookup` 工具（只返回意图与查询词，由 agent 搜索） | `wechat_lookup` | 1–2 天 |
| **Batch 6** | 收尾：会话密钥改 SecretRef、启动自检（见 §6）、`openclaw plugins validate`、本地 `--link` 安装冒烟测试、文档冻结、版本号定为 0.1.0 | — | 2–3 天 |
| **Batch 7（发布后）** | `clawhub package publish --dry-run` → 修复 → 正式发布（Community）→ 申请 Verified（附 290 项审计 + 133 个 Python 测试 + 本插件测试清单作证据） | — | 发布几天；审核 3–5 个工作日（若受理） |

总计：Batch 1–6 约 **2–4 周**（与上一轮调查的估计一致），
Batch 7 另计。

### Batch 1 落地记录（2026-12-07，已完成，无回滚）

- **工具（10 个）**：`wechat_dice`、`wechat_pick`、`wechat_eat`、
  `wechat_fortune`、`wechat_joke`、`wechat_compliment`、
  `wechat_countdown`、`wechat_daily`（kind: sentence/tip/word/
  outfit/song/greeting/pomodoro/water）、`wechat_game`（kind: rps/
  guess/riddle/riddle_guess/idiom/truth/coin）、`wechat_humanize`。
  选了“每类一个工具”而不是一个总分发工具：工具名在模型侧
  可发现、可单独开关，`contracts.tools` 与入口元数据一一对应。
- **源码**：`src/seed.ts`（sha256 种子 + 上海墙钟）、`src/data.ts`
  （全部词表，Python 原文照搬）、`src/fun.ts`、`src/games.ts`、
  `src/humanize.ts`、`src/index.ts`（`defineToolPlugin` 入口）。
- **验证**：`npm test` **29 个测试，29 通过**（2 个脚手架 +
  24 个纯函数/工具测试 + 1 个元数据测试 + 1 个运行时冒烟测试
  + 1 个工具元数据一致性测试）；`npx tsc` 通过；
  `openclaw plugins validate --root .` 输出
  `Plugin wechat-hardened is valid.`；`openclaw plugins build`
  已跑，manifest 元数据已刷新。
- **落地时改的三个决定**（都写进 README Dev notes）：
  1. 入口用 `defineToolPlugin` 而不用脚手架的
     `definePluginEntry` + `api.registerTool`：只有静态声明的
     工具元数据能被 validate / ClawHub 读到；命令式注册的
     工具 validate 报“does not expose tool or feature authoring
     metadata”。`execute()` 返回纯 JSON `{ text, ... }`，运行
     时再包成 `{ content, details }`。
  2. `categories` 由 `["messaging", "other"]` 改为 `["channels"]`：
     `messaging` 不是合法分类，新发布只接受一个分类。
  3. 测试改为导入编译后的 `dist/`：Node 类型剥离解析不了
     `.js` 后缀指向 `.ts` 源码的导入，所以 `npm test` 先构建。
     另：本沙箱 `npm install` 会被 `EPERM chown` 拦住（自动装
     openclaw peer 依赖时触发），改用 `npm pack` 解包 typebox /
     typescript + 软链全局 openclaw 的办法装依赖。
- **种子随机数说明**：Python 用 `random.Random(sha256-int)`，
  TS 用 sha256 → mulberry32，序列不同但契约相同（同一 seed 文本
  → 同一结果）；seed 格式不变。
- **一个测试用例修**：身份问题边界用例原写
  “你是不是AI做的PPT？”（12 字）期望 false，但 Python 版同样
  会判 true（阈值是 `len <= 12`），改成更长的句子后通过。
  功能代码没动。
- **下一步：Batch 2**（权限层：遮蔽、限流、审批流、绑定二次
  确认、发送路径校验）。Batch 2 的工具多半是内部函数 + 钩子，
  不一定每个都注册为 agent 工具——落地时按“是否需要模型调
  用”决定，`contracts.tools` 只列模型可见的。

## 4. 测试标准

- 沿用 Python 版的规矩：功能没测试就不算完成。
- 每个工具一个测试文件（`tests/<tool>.test.ts`），用 Node
  内置 `node:test` + `node:assert/strict`，不引入测试框架依赖。
- 必测项：权限（非主人调 owner-only 工具被拒）、DND（23:00
  与 07:00 边界）、摘要截断、提醒解析（中文数字/农历/过去时间
  拒绝）、路径穿越拒绝、损坏 JSON 文件不静默清掉、同一天同
  一人运势/猜数字/谜底固定。
- 发布前：`npm test` 全过 + `tsc` 通过 + `openclaw plugins
  validate` 通过 + `npm pack` 打包后按用户将实际安装的方式
  装一次冒烟测试。

## 5. 风险点

1. **插件无沙箱**：在 Gateway 进程内跑，权限等同 Gateway。
   缓解：最小权限（只注册需要的工具）、`plugins.allow` pin
   死、源码公开可审、ClawHub 自动扫描 + 申请 Verified。
2. **Verified 路径不确定**：社区代码插件能否拿到 Verified 没有
   公开成功先例（issue #1301 / RFC #2272）。接受上限 Community。
3. **工具名冲突静默跳过**：注册前用 `openclaw plugins inspect`
   核对，工具名加 `wechat_` 前缀。
4. **时区**：Gateway 跑在宿主时区，DND/摘要/运势都按
   Asia/Shanghai 墙钟算。`dnd.ts` 要求调用方先转成上海时间；
   Batch 3 落地时必须用 `Intl.DateTimeFormat("zh-CN",
   {timeZone: "Asia/Shanghai"})` 统一取墙钟，禁止用宿主本地时间。
5. **提醒无后台定时器**：限制不变，靠 Gateway cron 轮询触发；
   机器暂停（云电脑免费版）时提醒不响，要在 README 写明。
6. **微信通道仍是官方插件**：本插件解决不了“官方通道本身”的
   任何问题；通道升级、pairing 失效、2.4.10 兼容性都跟腾讯走。
7. **Muse 的记忆/工具不在 OpenClaw 里**：OpenClaw 里的 agent
   不是现在这个 Muse；查作业、学习通进度这类要读 Muse 记忆的
   功能，在 OpenClaw 形态下没有数据源——已列为 ❌，不硬搬。
8. **pluginApi 漂移**：OpenClaw 插件 API 标为 experimental，
   已 pin `>=2026.10.4`；发版前必须对着装好的 2026.12.4 实测
   `validate`，过期 API（2026-12-31 后移除的同步 SQLite 成员）
   一律不用。
9. **同步 SQLite 成员 2026-12-31 后移除**：只用异步 API。
10. **不要伪造背书**：包名、描述、README 里不得写“腾讯官方”、
    “Muse 官方”、“OpenClaw 官方”。本插件是社区插件，目标最多
    Verified。

## 6. P1–P22 对照：Python 补丁在插件形态下由什么替代

| 补丁 | 原意图 | 插件形态下的替代 |
|---|---|---|
| P1 更新无 hash 拒装 | 防供应链投毒 | ClawHub 发布自带版本历史 + 自动扫描；Gateway 安装策略 `security.installPolicy` |
| P2 登录跳转只跟腾讯域名 | 防 token 外泄 | 官方通道内部处理；本插件不发登录请求 |
| P3 凭证加密存放 | session 明文 | SecretRef / `${ENV_VAR}`；微信 session 由官方通道保管 |
| P4 绑定 5 分钟 + 主聊天二次确认 | 防首发者冒充主人 | 官方 pairing + 本插件 Batch 2 的二次确认 |
| P5 媒体后缀白名单 | 防路径穿越写文件 | Batch 2 `validate_send_path` + Batch 4 表情包校验 |
| P6 媒体下载地址白名单 | 防 SSRF | 官方通道内部处理；本插件不直接下载媒体 |
| P7 验证码 URL 编码 | 防参数注入 | 不适用（无登录流程） |
| P8 API 响应上限 10MB | 防内存撑爆 | 不适用；工具返回值由 Gateway 限制 |
| P9 安全随机数 `secrets` | 防可预测 id | Node `crypto.randomInt` / `randomUUID` |
| P10 引用缓存 7 天/2000 条 | 防无限增长 | Batch 3 的存储上限（同一思路，写进各存储函数） |
| P11 去重上限 5000 | 防重复回复 | 由官方通道去重；本插件的提醒发送去重（`--key` 思路）保留在 Batch 3 |
| P12 health 不打 poll.log | 防消息原文外泄 | 不适用（无 poll.log）；日志脱敏写进 Batch 6 自检 |
| P13 媒体下载先验 HTTP 状态 | 防读错误 body | 不适用 |
| P14–P18（限流/审批/时区/摘要/hook 等，见 AUDIT） | 各见 AUDIT | 限流、审批、时区、摘要 → Batch 2/3 照搬；hook 脱敏 → Gateway 日志配置 |
| P19 会话加密接线 | 加密落盘 | SecretRef（见 §2.1） |
| P20 跨域重定向守卫 | 防 token 跟跳转外泄 | 官方通道内部处理 |
| P21 发送账本 7 天 | 防重发 | Batch 3 提醒发送去重保留 7 天 |
| P22 版本通知不推原文 | 防社工诱导 | 插件更新通知只发版本号 + 链接（写进 SKILL.md） |

Batch 6 的启动自检清单（替代 `verify_hardening.py`）：清单
版本 = P1–P22 对照表已落实、ownerId 已配、dataDir 权限 0700、
`plugins.allow` 含本插件 id、工具名全部在 `contracts.tools` 内、
无同步 SQLite 调用、README 无“官方”字样。

## 7. 不做的事（本轮）

- 不提交 ClawHub、不申请 Verified、不注册、不付费。
- 不装 `openclaw` 依赖、不跑 `openclaw plugins init/build`。
- 不在 Muse 虚拟机上执行被拦的第三方桥代码。
- 不冒充官方；npm scope 在发布前由用户定，脚手架暂用无 scope
  包名 `openclaw-wechat-hardened`。
