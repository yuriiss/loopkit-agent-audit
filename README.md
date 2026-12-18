# loopkit-agent-audit

Zero-dependency CLI and AI coding-agent skill that scans React and Next.js projects for **10 critical AI-agent trust and safety UI patterns**.

Built and maintained as an open-source utility by [Loopkit UI](https://loopkitui.com).

## Why this exists

Most AI-agent demos hide multi-step tool execution behind a single chat bubble and a spinner. When agents move into real products, users need visibility and control: what tools ran, what requires approval, how much a run cost, and how to stop or recover from a failure.

`loopkit-agent-audit` checks your React/Next.js codebase in milliseconds with zero runtime dependencies and gives you an actionable score (0–100) and remediation list.

## The 10 Audited Patterns

| # | Rule ID | Severity | Weight | What it checks |
|---|---------|----------|--------|----------------|
| 1 | `hitl-gates` | Critical | 14 | Human-in-the-loop approval gates (`ApprovalGate`, `onApprove`/`onReject`, `pendingApproval`) |
| 2 | `audit-log` | Critical | 12 | Immutable action history / audit timeline (`auditLog`, `actionLog`, `AuditTimeline`) |
| 3 | `trace-visibility` | Critical | 12 | Step-by-step tool call & execution trace UI (`toolCalls`, `executionTrace`, `AgentTrace`) |
| 4 | `destructive-confirmation` | Critical | 12 | Confirmation dialogs for irreversible operations (`ConfirmDialog`, `AlertDialog`, `destructive`) |
| 5 | `cost-caps` | High | 10 | Token / USD usage meters and hard budget or step caps (`tokenUsage`, `costCap`, `maxSteps`) |
| 6 | `error-recovery` | High | 10 | `ErrorBoundary`, structured error cards, and retry/fallback controls |
| 7 | `streaming-abort` | High | 8 | `AbortController` and Stop/Cancel controls for in-flight runs |
| 8 | `permission-scopes` | High | 8 | Explicit read-only vs write/external tool permission visibility |
| 9 | `source-grounding` | Medium | 7 | Citations, source links, and grounding indicators for agent claims |
| 10 | `state-transparency` | Medium | 7 | Explicit lifecycle states (`thinking`, `waiting_approval`, `running_tool`, `failed`) |

## Usage

Requires Node.js 18+. No `npm install` needed.

```bash
# Clone the repository
git clone https://github.com/yuriiss/loopkit-agent-audit.git
cd loopkit-agent-audit

# Audit current directory
node bin/cli.mjs .

# Markdown report for PR comments
node bin/cli.mjs ./apps/web --format md

# JSON output for scripts
node bin/cli.mjs ./apps/web --json

# CI quality gate: fail if score < 75 or any critical pattern is missing
node bin/cli.mjs ./apps/web --min-score 75 --strict
```

### Example Output

```text
loopkit-agent-audit v1.0.0
Project: my-agent-app (/workspace/my-agent-app)
Detected: next@15.1.0, react@19.0.0, vercel-ai-sdk
Files scanned: 42
Trust Score: 62/100 (Grade C) — 6/10 patterns found, 2 critical missing

[PASS] CRITICAL Audit Log & Action History (audit-log)
       Evidence: src/components/AuditTimeline.tsx:14 (AuditTimeline)
[FAIL] CRITICAL Human-in-the-Loop Approval Gates (hitl-gates)
       Fix: Introduce an explicit approval gate component that previews the exact action payload and requires Approve / Reject before execution.
...
```

## Using with AI Coding Agents (`SKILL.md`)

Copy `SKILL.md` into your agent's skills directory (Claude Code, Cursor, Codex, etc.) so your coding agent can audit your frontend automatically before shipping.

## Ready-to-use React/Next.js Agent UI Components

If your audit flags missing approval screens, audit timelines, or multi-agent control panels, explore production-ready patterns at **[loopkitui.com](https://loopkitui.com)** (or connect via MCP at `https://loopkitui.com/api/mcp`).

## Development & Tests

```bash
npm test
```

## License

MIT © 2026 [Loopkit UI](https://loopkitui.com)
