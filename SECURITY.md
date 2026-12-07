# Security Policy

## What this project is — and is not

This is a community OpenClaw companion plugin (scaffold, Batch 0).
It is **not** a WeChat channel and **not** an official Tencent /
WeChat / OpenClaw / Muse product. The actual WeChat connection is
the official Tencent plugin `@tencent-weixin/openclaw-weixin`.

Plugins run in-process with Gateway privileges and are **not
sandboxed**. Inspect the code before enabling it, pin
`plugins.allow`, and never run it with credentials you cannot
revoke.

## Reporting a vulnerability

Please open a GitHub issue titled `[security] …` describing the
issue, the affected file and version, and steps to reproduce if
you have them. **Do not include any real session token, QR code,
phone number, WeChat ID, or other personal data** in the report —
use placeholders.

There is no paid bug bounty. Reports are handled on a best-effort
basis; confirmed issues are fixed and noted in CHANGELOG.md.
