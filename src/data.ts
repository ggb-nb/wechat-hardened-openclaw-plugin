/**
 * Data tables for Batch 1 — ported verbatim from
 * ~/workspace/wechat-bridge-hardened/features.py (same strings, same
 * order). Only the two non-idioms the Python suite caught ("然然可可",
 * "懈怠") are absent here — the corrected idiom table is used.
 *
 * Honesty notes carried over from the Python side:
 * - DAILY_WORDS is 40 common CET-4 words, NOT the full CET-4 list.
 * - SONG_LIST recommends titles only; there is no playback.
 * - Example sentences use generic phrasing only, no verifiable facts.
 */
export const COLD_JOKES: readonly string[] = [
  "为什么程序员分不清万圣节和圣诞节？因为 Oct 31 == Dec 25。",
  "我问冰箱：你冷吗？它说：我很冷，但我很能装。",
  "为什么海鸥飞过海？因为它想看海的另一边有没有人等它。",
  "今天的我比昨天更聪明一点点——因为昨天我还没学会这句冷笑话。",
];

export const COMPLIMENTS: readonly string[] = [
  "你今天这句话说得很有水平，我记下了。",
  "跟你聊天很舒服，思路又清楚。",
  "你这个想法不错，继续，我听着呢。",
];

export const EAT_CHOICES: readonly string[] = [
  "米粉", "螺蛳粉", "炒饭", "面条", "饺子",
  "麻辣烫", "沙县小吃", "盖浇饭", "汉堡", "轻食沙拉",
];

export const FORTUNE_LINES: readonly string[] = [
  "宜：慢慢来，别急",
  "宜：先做最难的那一件",
  "宜：喝杯水，起来走走",
  "宜：给喜欢的人发条消息",
  "宜：早点睡，别熬",
];

export const DAILY_SENTENCES: readonly string[] = [
  "慢慢来，别急，一天做一点就够了。",
  "先做最难的那一件，剩下的就顺了。",
  "今天也要好好吃饭，好好睡觉。",
  "别和别人比进度，和昨天的自己比就好。",
  "想不明白的时候，先去走一走。",
  "小事做好了，大事自然就来了。",
  "累了就歇一会儿，歇好了再继续。",
];

export const HEALTH_TIPS: readonly string[] = [
  "久坐一小时就起来走一走，喝口水。",
  "睡前一小时少看手机，眼睛和脑子都歇一歇。",
  "吃饭别太快，细嚼慢咽，胃会舒服点。",
  "每天晒一会儿太阳，记得别晒太久。",
  "多喝水，别等渴了才想起来喝。",
  "脖子酸了就转一转，别一直低头。",
];

export const GREETING_REPLIES: Readonly<Record<string, string>> = {
  早安: "早安，今天也要慢慢来，别急。",
  早上好: "早安，今天也要慢慢来，别急。",
  晚安: "晚安，早点睡，明天见。",
};

/** Idiom chain table: key -> next idiom. Every value starts with the
 * last character of its key; every entry is a real 4-character idiom. */
export const IDIOM_DICT: Readonly<Record<string, string>> = {
  一心一意: "意气风发",
  意气风发: "发愤图强",
  发愤图强: "强人所难",
  强人所难: "难能可贵",
  心想事成: "成千上万",
  成千上万: "万事如意",
  万事如意: "意气风发",
  开开心心: "心想事成",
};

export interface Riddle {
  question: string;
  answer: string;
}
export const RIDDLES: readonly Riddle[] = [
  { question: "什么东西越洗越脏？", answer: "水" },
  { question: "什么东西白天睡、晚上醒？", answer: "蝙蝠" },
  { question: "什么人一年只工作一天？", answer: "圣诞老人" },
  { question: "什么东西不用电也能发光？", answer: "萤火虫" },
  { question: "什么东西天上有、地上无？", answer: "云" },
];

export interface DailyWord {
  word: string;
  meaning: string;
  example: string;
}
/** 40 common CET-4 words, rotating by date (~40 days per cycle). */
export const DAILY_WORDS: readonly DailyWord[] = [
  { word: "consistent", meaning: "adj. 一致的；持续的", example: "Be consistent with your plan." },
  { word: "approach", meaning: "n. 方法；接近 v. 接近", example: "Try a different approach." },
  { word: "plastic", meaning: "adj. 塑料的；可塑的", example: "Plastic can be reshaped when heated." },
  { word: "crush", meaning: "n. 暗恋；心动的人", example: "She has a crush on him." },
  { word: "focus", meaning: "v./n. 集中；焦点", example: "Focus on one thing at a time." },
  { word: "habit", meaning: "n. 习惯", example: "Good habits take time to build." },
  { word: "patient", meaning: "adj. 有耐心的；n. 病人", example: "Be patient with yourself." },
  { word: "achieve", meaning: "v. 实现；达到", example: "Hard work helps you achieve your goals." },
  { word: "benefit", meaning: "n. 好处；v. 受益", example: "Reading brings many benefits." },
  { word: "challenge", meaning: "n. 挑战；v. 挑战", example: "Learning a new language is a challenge." },
  { word: "communicate", meaning: "v. 交流；沟通", example: "We communicate with each other every day." },
  { word: "confident", meaning: "adj. 自信的", example: "She feels confident about the exam." },
  { word: "decide", meaning: "v. 决定", example: "I need to decide what to do next." },
  { word: "develop", meaning: "v. 发展；开发", example: "Good habits develop slowly over time." },
  { word: "education", meaning: "n. 教育", example: "Education changes people's lives." },
  { word: "efficient", meaning: "adj. 高效的", example: "An efficient plan saves time." },
  { word: "environment", meaning: "n. 环境", example: "We should protect our environment." },
  { word: "experience", meaning: "n. 经验；经历", example: "Travel gives you new experience." },
  { word: "improve", meaning: "v. 提高；改善", example: "Practice helps you improve your English." },
  { word: "important", meaning: "adj. 重要的", example: "Sleep is important for your health." },
  { word: "influence", meaning: "v./n. 影响", example: "Friends can influence each other." },
  { word: "interest", meaning: "n. 兴趣；v. 使感兴趣", example: "I have a great interest in history." },
  { word: "knowledge", meaning: "n. 知识", example: "Knowledge comes from reading and practice." },
  { word: "language", meaning: "n. 语言", example: "English is a useful language to learn." },
  { word: "material", meaning: "n. 材料；adj. 物质的", example: "This book is good study material." },
  { word: "necessary", meaning: "adj. 必要的", example: "Sleep is necessary for good health." },
  { word: "opportunity", meaning: "n. 机会", example: "This is a good opportunity to learn." },
  { word: "particular", meaning: "adj. 特别的；特定的", example: "I like this particular song very much." },
  { word: "pressure", meaning: "n. 压力", example: "Too much pressure is bad for your health." },
  { word: "quality", meaning: "n. 质量；品质", example: "Good sleep improves the quality of your day." },
  { word: "receive", meaning: "v. 收到；接受", example: "I received a letter from my friend." },
  { word: "recognize", meaning: "v. 认出；认识到", example: "I recognize his voice at once." },
  { word: "resource", meaning: "n. 资源", example: "Time is our most valuable resource." },
  { word: "society", meaning: "n. 社会", example: "We live in a fast-changing society." },
  { word: "support", meaning: "v./n. 支持", example: "My friends support me when I feel tired." },
  { word: "technology", meaning: "n. 技术；科技", example: "Technology makes life easier in many ways." },
  { word: "various", meaning: "adj. 各种各样的", example: "There are various ways to learn English." },
  { word: "understand", meaning: "v. 理解；明白", example: "I understand what you mean." },
  { word: "value", meaning: "n. 价值；v. 重视", example: "I value our friendship very much." },
  { word: "traditional", meaning: "adj. 传统的", example: "The Spring Festival is a traditional holiday in China." },
];

export interface Song {
  title: string;
  artist: string;
  mood: string;
}
/** Song titles only — no playback. Moods: 想念 / 治愈 / 打气 / 安静. */
export const SONG_LIST: readonly Song[] = [
  { title: "晴天", artist: "周杰伦", mood: "想念" },
  { title: "稻香", artist: "周杰伦", mood: "治愈" },
  { title: "夜曲", artist: "周杰伦", mood: "安静" },
  { title: "有何不可", artist: "许嵩", mood: "想念" },
  { title: "孤勇者", artist: "陈奕迅", mood: "打气" },
  { title: "平凡之路", artist: "朴树", mood: "治愈" },
  { title: "起风了", artist: "买辣椒也用券", mood: "想念" },
  { title: "海阔天空", artist: "Beyond", mood: "打气" },
  { title: "童话", artist: "光良", mood: "想念" },
  { title: "后来", artist: "刘若英", mood: "想念" },
  { title: "夜空中最亮的星", artist: "逃跑计划", mood: "打气" },
  { title: "小幸运", artist: "田馥甄", mood: "治愈" },
];

export const TRUTH_QUESTIONS: readonly string[] = [
  "最近让你最开心的一件小事是什么？",
  "如果明天不用上课/上班，你最想做什么？",
  "你最近单曲循环最多的一首歌是哪首？",
  "说一个你一直想学、但还没开始学的东西。",
  "你小时候最想长大后当什么？",
  "最近一次笑出声是因为什么？",
  "如果可以和任何人吃一顿饭，你想和谁吃？",
  "你手机里最近一张照片拍的是什么？",
];

export const OUTFIT_COLORS: readonly string[] = [
  "米白", "浅蓝", "墨绿", "暖灰", "卡其", "藏青", "砖红", "淡粉",
];

export const POMODORO_TEXT =
  "番茄钟用法：专注 25 分钟，休息 5 分钟，算一个番茄；" +
  "做满 4 个番茄后长休息 15 到 30 分钟。手机上定个闹钟就行，" +
  "我这边没有后台计时，到点不会自动叫你。";

export const WATER_LINES: readonly string[] = [
  "喝口水吧，起来走一走，别一直坐着。",
  "水杯空了就接满，别等渴了才想起来。",
  "喝口水，眼睛也离开屏幕歇一会儿。",
];
