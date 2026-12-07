/**
 * Role gate — ported from access_control.py (Batch 1 target; this
 * file is the scaffold copy of the two pure pieces, tests in
 * tests/access.test.ts).
 *
 * Roles: "owner" = the one bound WeChat id; "other" = everyone else.
 * Other people are CHAT-ONLY: no tools, no owner data, no settings,
 * no proactive push. Any extra permission needs the owner's approval
 * in the main Muse/OpenClaw chat — never in WeChat.
 */
export const REFUSAL = "这个我不能说，你直接问他本人。";

export type SenderRole = "owner" | "other";

export function classifySender(senderId: string, ownerId: string): SenderRole {
  if (!senderId || !ownerId) return "other"; // fail closed
  return senderId === ownerId ? "owner" : "other";
}

export function requireOwner(role: SenderRole): void {
  if (role !== "owner") throw new Error(REFUSAL);
}
