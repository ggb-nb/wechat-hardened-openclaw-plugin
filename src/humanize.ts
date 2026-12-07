/**
 * Message splitting — ported from features.py (`humanize_reply` /
 * `_split_sentences` / `_split_with_code_blocks`).
 *
 * Contract (same as Python):
 * - This module only splits text into bubbles without dropping content
 *   and without rewriting wording. Style, tone and identity answers
 *   are the calling agent's job, not this module's.
 * - Each bubble is at most MAX_BUBBLE_CHARS (300) characters.
 * - Empty input returns [] — never a fake acknowledgement.
 * - Long content may exceed MAX_BUBBLES (3); content is preserved,
 *   bubbles are capped instead of being merged into one giant bubble.
 * - Fenced code blocks are chunked line-by-line, each chunk keeping
 *   its opening fence + language tag and a closing fence.
 */
export const MAX_BUBBLE_CHARS = 300;
export const MAX_BUBBLES = 3;

function splitSentences(text: string): string[] {
  // Split after 。！？；… with or without a space; split after .!?
  // only when followed by a space + capital/Chinese/quote, so "3.14"
  // and "e.g." are not split (Python behaviour kept).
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
 * Split a reply into bubbles without dropping content.
 * Returns [] for empty input.
 */
export function humanizeReply(text: string): string[] {
  if (!(text ?? "").trim()) return [];
  if (text.includes("```")) return splitWithCodeBlocks(text);

  const sentences: string[] = [];
  for (const line of text.split("\n")) sentences.push(...splitSentences(line));

  // Drop parts that are only punctuation; keep every other sentence verbatim.
  const cleaned = sentences.filter(
    (p) => p && ![...p].every((ch) => "。！？.!?，,：:、；… ".includes(ch)),
  );
  if (cleaned.length === 0) return [];

  // Greedy-merge short sentences so a reply is not one bubble per clause.
  const merged: string[] = [];
  for (const p of cleaned) {
    if (merged.length > 0 && merged[merged.length - 1].length + p.length < 60) {
      const sep =
        /[A-Za-z0-9.]$/.test(merged[merged.length - 1]) && /^[A-Za-z\u4e00-\u9fff]/.test(p)
          ? " "
          : "";
      merged[merged.length - 1] += sep + p;
    } else {
      merged.push(p);
    }
  }
  const parts: string[] = [];
  for (const p of merged) parts.push(...splitLongPart(p, MAX_BUBBLE_CHARS));
  return parts;
}
