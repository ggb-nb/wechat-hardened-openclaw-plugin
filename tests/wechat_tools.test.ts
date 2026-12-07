import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import entry from "../dist/index.js";
import { getToolPluginMetadata } from "openclaw/plugin-sdk/tool-plugin";

// Batch 1: the entry must expose static tool metadata (this is what
// `openclaw plugins validate` and ClawHub read without loading the
// runtime), and the declared tools must match openclaw.plugin.json
// contracts.tools exactly — a drift here means a tool is either
// invisible to the Gateway or declared but never registered.
test("entry exposes 10 Batch 1 tools in its metadata", () => {
  const meta = getToolPluginMetadata(entry);
  assert.ok(meta, "defineToolPlugin entry must expose metadata");
  assert.equal(meta.id, "wechat-hardened");
  const names = meta.tools.map((t) => t.name).sort();
  assert.deepEqual(names, [
    "wechat_compliment",
    "wechat_countdown",
    "wechat_daily",
    "wechat_dice",
    "wechat_eat",
    "wechat_fortune",
    "wechat_game",
    "wechat_humanize",
    "wechat_joke",
    "wechat_pick",
  ]);
});

test("manifest contracts.tools matches the entry metadata", () => {
  const manifest = JSON.parse(readFileSync(new URL("../openclaw.plugin.json", import.meta.url), "utf8"));
  const meta = getToolPluginMetadata(entry);
  assert.ok(meta);
  assert.deepEqual(
    [...manifest.contracts.tools].sort(),
    meta.tools.map((t) => t.name).sort(),
  );
});
