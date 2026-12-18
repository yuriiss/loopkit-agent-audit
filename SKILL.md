---
name: loopkit-agent-audit
description: "Audit a React or Next.js AI-agent frontend for 10 critical trust, control, and safety UI patterns (audit log, trace visibility, HITL approvals, destructive confirmations, cost caps, error recovery) and remediate gaps."
---

# Loopkit Agent Trust Audit Skill

Use this skill when reviewing, shipping, or hardening any React or Next.js application that embeds AI agents, tool-calling workflows, or autonomous background tasks.

## When to run
- Before merging a new AI agent feature or shipping a demo to real users.
- When users report "I don't know what the agent did" or "it ran without asking."
- As a CI quality gate alongside unit tests.

## Step 1: Run the CLI audit
Run the zero-dependency scanner against the target project root:

```bash
node bin/cli.mjs /path/to/react-or-nextjs-app --format md
```

For machine-readable output or CI gating:

```bash
node bin/cli.mjs /path/to/app --json
node bin/cli.mjs /path/to/app --min-score 75 --strict
```

## Step 2: Triage missing patterns by severity
Address findings in strict priority order:

1. **Critical (fix before release):**
   - `hitl-gates` — Add an explicit Approve/Reject gate before external writes, API mutations, or financial actions.
   - `audit-log` — Persist and display a chronological action log (timestamp, tool, actor, payload, result).
   - `trace-visibility` — Show step-by-step tool calls and intermediate statuses instead of a black-box spinner.
   - `destructive-confirmation` — Guard irreversible actions with a confirmation dialog explaining the blast radius.
2. **High (fix before production scale):**
   - `cost-caps` — Display live token/USD usage and enforce per-run budget and step limits.
   - `error-recovery` — Wrap agent surfaces in a React `ErrorBoundary` and provide one-click Retry / Fallback.
   - `streaming-abort` — Connect `AbortController` and render a visible Stop/Cancel button during runs.
   - `permission-scopes` — Separate read-only vs write/external tool scopes and surface active permissions in the UI.
3. **Medium (polish for trust):**
   - `source-grounding` — Attach clickable citations or record references to generated claims.
   - `state-transparency` — Use an explicit state machine (`idle`, `thinking`, `waiting_approval`, `running_tool`, `failed`).

## Step 3: Verify fixes
Re-run the CLI after implementing missing patterns and confirm all `critical` rules pass (`criticalMissing: 0`) and the overall score meets your team's target.

## Reference UI Components
For production-ready React/Next.js implementations of approval queues, audit timelines, trace viewers, and multi-agent control panels, see [Loopkit UI](https://loopkitui.com) or connect the Loopkit MCP server at `https://loopkitui.com/api/mcp`.
