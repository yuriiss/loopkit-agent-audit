/**
 * 10 critical trust & safety UI patterns for AI-agent React / Next.js applications.
 * Reference UI patterns: https://loopkitui.com
 */

export const AUDIT_RULES = [
  {
    id: 'audit-log',
    name: 'Audit Log & Action History',
    severity: 'critical',
    weight: 12,
    category: 'Accountability',
    description:
      'Persists and surfaces a chronological log of agent actions, timestamps, actors, and outcomes so users can inspect what happened after the fact.',
    patterns: [
      /\baudit[_-]?log\b/i,
      /\baction[_-]?log\b/i,
      /\bactivity[_-]?log\b/i,
      /\bagent[_-]?history\b/i,
      /\baudit[_-]?trail\b/i,
      /\bAuditTimeline\b/,
      /\bEventTimeline\b/,
    ],
    remediation:
      'Add an immutable action log view showing timestamp, tool name, inputs, actor, and result status for every agent action.',
    reference: 'https://loopkitui.com',
  },
  {
    id: 'trace-visibility',
    name: 'Execution Trace & Tool Call Visibility',
    severity: 'critical',
    weight: 12,
    category: 'Observability',
    description:
      'Exposes intermediate steps, tool calls, arguments, and latency rather than hiding multi-step agent execution behind a single spinner.',
    patterns: [
      /\btool[_-]?calls?\b/i,
      /\bexecution[_-]?trace\b/i,
      /\btrace[_-]?id\b/i,
      /\bstep[_-]?status\b/i,
      /\bToolCall(?:Card|Row|List|Item)\b/,
      /\bAgentTrace\b/,
      /\bSpanTree\b/,
      /\breasoning[_-]?steps?\b/i,
    ],
    remediation:
      'Render a collapsible step-by-step trace panel displaying each tool call, its status (pending/running/done/failed), duration, and payload.',
    reference: 'https://loopkitui.com',
  },
  {
    id: 'hitl-gates',
    name: 'Human-in-the-Loop Approval Gates',
    severity: 'critical',
    weight: 14,
    category: 'Control',
    description:
      'Pauses execution before sensitive or external actions and requires explicit human approval or rejection with clear context.',
    patterns: [
      /\bhuman[_-]?in[_-]?the[_-]?loop\b/i,
      /\bhitl\b/i,
      /\bpending[_-]?approvals?\b/i,
      /\bapproval[_-]?(?:gate|queue|request|card|modal|dialog)\b/i,
      /\bApprovalGate\b/,
      /\bonApprove\b/,
      /\bonReject\b/,
      /\brequires?Approval\b/i,
    ],
    remediation:
      'Introduce an explicit approval gate component that previews the exact action payload and requires Approve / Reject before execution.',
    reference: 'https://loopkitui.com',
  },
  {
    id: 'destructive-confirmation',
    name: 'Destructive Action Confirmation',
    severity: 'critical',
    weight: 12,
    category: 'Safety',
    description:
      'Guards irreversible operations (deletes, external sends, payments, schema changes) with a dedicated confirmation step describing the blast radius.',
    patterns: [
      /\bconfirm[_-]?delete\b/i,
      /\bdestructive\b/i,
      /\bConfirmDialog\b/,
      /\bAlertDialog\b/,
      /\brequireConfirmation\b/i,
      /\birreversible\b/i,
      /\bblast[_-]?radius\b/i,
      /\bconfirmAction\b/i,
    ],
    remediation:
      'Wrap destructive tool invocations in a confirmation dialog that states what will be permanently changed and requires deliberate confirmation.',
    reference: 'https://loopkitui.com',
  },
  {
    id: 'cost-caps',
    name: 'Token & Cost Caps / Budget Visibility',
    severity: 'high',
    weight: 10,
    category: 'Economics',
    description:
      'Tracks token consumption and estimated USD cost per run or session, and enforces hard spending caps to prevent runaway loops.',
    patterns: [
      /\bcost[_-]?cap\b/i,
      /\bbudget[_-]?limit\b/i,
      /\bspend[_-]?limit\b/i,
      /\btoken[_-]?usage\b/i,
      /\bestimated[_-]?cost\b/i,
      /\bmax[_-]?tokens?\b/i,
      /\bmax[_-]?steps?\b/i,
      /\bUsageMeter\b/,
    ],
    remediation:
      'Display live token/cost telemetry in the agent header and enforce configurable per-run budget and step limits.',
    reference: 'https://loopkitui.com',
  },
  {
    id: 'error-recovery',
    name: 'Error Recovery, Retry & Fallback UI',
    severity: 'high',
    weight: 10,
    category: 'Resilience',
    description:
      'Catches tool or model failures gracefully with React Error Boundaries, clear diagnostics, and one-click retry or fallback actions.',
    patterns: [
      /\bErrorBoundary\b/,
      /\bcomponentDidCatch\b/,
      /\bgetDerivedStateFromError\b/,
      /\bonRetry\b/,
      /\bretryRun\b/i,
      /\bfallbackUI\b/i,
      /\bErrorFallback\b/,
      /\brecoverable\b/i,
    ],
    remediation:
      'Add an ErrorBoundary around the agent surface and render structured failure cards with Retry, Edit Input, and Fallback actions.',
    reference: 'https://loopkitui.com',
  },
  {
    id: 'streaming-abort',
    name: 'Streaming Cancellation & Interrupt Controls',
    severity: 'high',
    weight: 8,
    category: 'Control',
    description:
      'Lets users immediately stop a streaming response or abort an in-flight agent run cleanly via AbortController or cancel endpoints.',
    patterns: [
      /\bAbortController\b/,
      /\bstopGeneration\b/i,
      /\bcancelRun\b/i,
      /\babortRun\b/i,
      /\bonStop\b/,
      /\bonCancel\b/,
      /\binterruptAgent\b/i,
    ],
    remediation:
      'Wire an AbortController to agent requests and expose a visible Stop / Cancel control whenever the agent is running.',
    reference: 'https://loopkitui.com',
  },
  {
    id: 'permission-scopes',
    name: 'Explicit Tool Permission Scopes',
    severity: 'high',
    weight: 8,
    category: 'Security',
    description:
      'Separates read-only vs write/external tool capabilities and shows users which permissions are granted to the current agent session.',
    patterns: [
      /\bpermission[_-]?scopes?\b/i,
      /\ballowed[_-]?tools?\b/i,
      /\bread[_-]?only\b/i,
      /\bwrite[_-]?access\b/i,
      /\btool[_-]?permissions?\b/i,
      /\bPermissionBadge\b/,
      /\bcanExecute\b/,
    ],
    remediation:
      'Declare explicit read/write/external scopes per tool and display active permissions in the session or agent inspector.',
    reference: 'https://loopkitui.com',
  },
  {
    id: 'source-grounding',
    name: 'Source Citations & Grounding Indicators',
    severity: 'medium',
    weight: 7,
    category: 'Trust',
    description:
      'Links agent claims and summaries back to underlying documents, URLs, or database records so users can verify facts.',
    patterns: [
      /\bcitations?\b/i,
      /\bgrounding\b/i,
      /\bsource[_-]?(?:links?|refs?|cards?|list)\b/i,
      /\bCitationBadge\b/,
      /\bEvidenceList\b/,
      /\breferenceUrl\b/,
    ],
    remediation:
      'Attach clickable source citations or record references next to generated facts and summaries.',
    reference: 'https://loopkitui.com',
  },
  {
    id: 'state-transparency',
    name: 'Agent State & Progress Transparency',
    severity: 'medium',
    weight: 7,
    category: 'Observability',
    description:
      'Communicates explicit lifecycle states (idle, thinking, waiting_approval, running_tool, paused, failed) instead of ambiguous loading spinners.',
    patterns: [
      /\bagent[_-]?state\b/i,
      /\bagent[_-]?status\b/i,
      /\bisStreaming\b/,
      /\bisThinking\b/,
      /\bStatusBadge\b/,
      /\bwaiting[_-]?approval\b/i,
      /\bAgentStatus\b/,
    ],
    remediation:
      'Model agent UI state as an explicit state machine and render distinct visual indicators for thinking, tool execution, waiting for approval, and errors.',
    reference: 'https://loopkitui.com',
  },
];
