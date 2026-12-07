/**
 * Human-like reply splitting — ported from features.py
 * (`humanize_reply` / `_split_sentences` / `_split_with_code_blocks`
 * / `is_identity_question`).
 *
 * Contract (same as Python):
 * - Short sentences first, conclusion first is the *caller's* job;
 *   this module only splits text into bubbles without dropping content.
 * - Each bubble is at most MAX_BUBBLE_CHARS (300) characters.
 * - Banned AI-flavoured phrases ("作为AI", "很高兴为您服务", …)
 *   are stripped when they start a sentence part; a part that is
 *   only punctuation after stripping is dropped.
 * - Empty input returns [] — never a fake "收到" acknowledgement.
 * - Long content may exceed max_bubbles (3); content is preserved,
 *   bubbles are capped instead of being merged into one giant bubble.
 * - Fenced code blocks are chunked line-by-line, each chunk keeping
 *   its opening fence + language tag and a closing fence.
 *
 * Identity note: "看不出来是 AI" means everyday chat sounds human,
 * not lying when asked directly. A short message that IS an identity
 * question gets IDENTITY_ANSWER. The answer text is the Muse-side
 * wording from the Python port; if this plugin runs under a different
 * agent name, Batch 6 should substitute that name here.
 */
export const MAX_BUBBLE_CHARS = 300;
export const MAX_BUBBLES = 3;

export const IDENTITY_ANSWER = "对，我是 Muse，你微信里的助手。";

export const IDENTITY_QUESTION_WORDS: readonly string[] = [
  "是不是AI", "是不是 AI", "你是AI吗", "你是 AI 吗", "你是真人吗",
  "你是机器人吗", "你是机器人", "你是人还是AI", "你是人还是 AI",
  "你是Muse吗", "你是 Muse 吗",
];

export const BANNED_PHRASES: readonly string[] = [
  "作为AI", "作为 AI", "作为一个AI", "作为一个 AI", "作为人工智能",
  "作为语言模型", "我是一个AI", "我是AI助手", "我是 AI 助手",
  "As an AI", "In summary",
  "很高兴为您服务", "很高兴为你服务", "请问有什么可以帮您",
  "请问还有什么可以帮您", "希望对你有帮助", "如果还有其他问题",
  "以下是", "首先", "其次", "最后", "总的来说", "综上所述", "in summary",
];

/** True if the USER's message asks whether the bot is AI/human. */
export function isIdentityQuestion(text: string): boolean {
  const t = (text ?? "").trim();
  if (t.length > 12) return false; // long messages carry real requests
  return IDENTITY_QUESTION_WORDS.some((w) => t.includes(w));
}

function splitSentences(text: string): string[] {
  // Split after 。！？；… with or without a space; split after .!?
  // only when followed by a space + capital/Chinese/quote, so "3.14"
  // and "e.g." are not split (Python R5-59 behaviour kept).
  return text
    .split(/(?<=[。！？；…])\s*|(?<=[.!?])\s+(?=[A-Z\u4e00-\u9fff"“‘（(\[])/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function splitLongPart(part: string, cap: number): string[] {
  if (part.length <= cap) return [part];
  const out: string[] = [];
  for (let i = 0; i < part.length; i += cap) out.push(part.slice(i, i + cap));
  return out;
}

function splitWithCodeBlocks(text: string): string[] {
  const cap = MAX_BUBBLE_CHARS;
  const out: string[] = [];
  const fenceRe = /```[^\n]*\n/g;
  let pos = 0;
  let m: RegExpExecArray | null;
  while ((m = fenceRe.exec(text)) !== null) {
    const before = text.slice(pos, m.index).trim();
    if (before) out.push(...humanizeReply(before));
    const fence = m[0].replace(/\n$/, "");
    const end = text.indexOf("```", m.index + m[0].length);
    const body = end === -1 ? text.slice(m.index + m[0].length) : text.slice(m.index + m[0].length, end);
    pos = end === -1 ? text.length : end + 3;
    const lines = body.split("\n");
    let chunkLines: string[] = [];
    let chunkLen = fence.length + 4;
    for (const line of lines) {
      if (chunkLines.length > 0 && chunkLen + line.length + 1 > cap) {
        out.push(`${fence}\n${chunkLines.join("\n")}\n\`\`\``);
        chunkLines = [];
        chunkLen = fence.length + 4;
      }
      chunkLines.push(line);
      chunkLen += line.length + 1;
    }
    out.push(`${fence}\n${chunkLines.join("\n")}\n\`\`\``);
  }
  const tail = text.slice(pos).trim();
  if (tail) out.push(...humanizeReply(tail));
  return out.filter((b) => b.trim());
}

/**
 * Split a reply into human-like bubbles without dropping content.
 * Returns [] for empty input.
 */
export function humanizeReply(text: string): string[] {
  if (!(text ?? "").trim()) return [];
  const t = text.trim();
  if (
    t.length <= 12 &&
    (t.includes("是不是AI") || t.includes("是不是 AI") || t.includes("你是AI") || t.includes("你是 AI"))
  ) {
    return [IDENTITY_ANSWER];
  }
  if (text.includes("```")) return splitWithCodeBlocks(text);

  const sentences: string[] = [];
  for (const line of text.split("\n")) sentences.push(...splitSentences(line));

  const cleaned: string[] = [];
  for (let p of sentences) {
    for (const b of BANNED_PHRASES) {
      if (p.startsWith(b)) p = p.slice(b.length).replace(/^[，,：:、 ]+/, "");
    }
    // A stripped sentence ("希望对你有帮助。") must not leave an
    // orphan "。" behind.
    if (p && [...p].every((ch) => "。！？.!?，,：:、；… ".includes(ch))) p = "";
    if (p) cleaned.push(p);
  }
  if (cleaned.length === 0) return [];

  // Greedy-merge short sentences so a reply is not one bubble per clause.
  const merged: string[] = [];
  for (const p of cleaned) {
    if (merged.length > 0 && merged[merged.length - 1].length + p.length < 60) {
      const prev = merged[merged.length - 1];
      const sep = /[A-Za-z0-9.]$/.test(prev) && /^[A-Za-z\u4e00-\u9fff]/.test(p) ? " " : "";
      merged[merged.length - 1] = prev + sep + p;
    } else {
      merged.push(p);
    }
  }
  const parts: string[] = [];
  for (const p of merged) parts.push(...splitLongPart(p, MAX_BUBBLE_CHARS));
  return parts;
}
