import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  auditProject,
  formatTextReport,
  formatMarkdownReport,
  scoreToGrade,
} from '../src/scanner.mjs';
import { AUDIT_RULES } from '../src/rules.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI_PATH = path.resolve(__dirname, '../bin/cli.mjs');

function makeTempProject(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'loopkit-audit-test-'));
  for (const [relPath, content] of Object.entries(files)) {
    const full = path.join(dir, relPath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
  }
  return dir;
}

test('AUDIT_RULES has 10 rules totaling weight 100', () => {
  assert.equal(AUDIT_RULES.length, 10);
  const sum = AUDIT_RULES.reduce((acc, r) => acc + r.weight, 0);
  assert.equal(sum, 100);
});

test('empty project scores 0 and fails all 10 rules', () => {
  const dir = makeTempProject({
    'package.json': JSON.stringify({
      name: 'empty-next-app',
      dependencies: { next: '15.0.0', react: '19.0.0' },
    }),
    'src/app/page.tsx': 'export default function Page() { return <main>Hello</main>; }\n',
  });

  try {
    const report = auditProject(dir);
    assert.equal(report.project, 'empty-next-app');
    assert.deepEqual(report.frameworks, ['next@15.0.0', 'react@19.0.0']);
    assert.equal(report.filesScanned, 1);
    assert.equal(report.score, 0);
    assert.equal(report.grade, 'F');
    assert.equal(report.summary.passed, 0);
    assert.equal(report.summary.failed, 10);
    assert.equal(report.summary.criticalMissing, 4);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('fully instrumented project passes all 10 rules with score 100 (Grade A)', () => {
  const dir = makeTempProject({
    'package.json': JSON.stringify({
      name: 'trusted-agent-ui',
      dependencies: { next: '15.1.0', react: '19.0.0', ai: '4.0.0' },
    }),
    'src/components/AgentWorkspace.tsx': `
      import React from 'react';
      export function AgentWorkspace({
        auditLog,
        toolCalls,
        pendingApprovals,
        onApprove,
        onReject,
        tokenUsage,
        costCap,
        permissionScopes,
        citations,
        agentState,
      }) {
        const controller = new AbortController();
        const handleDelete = () => confirmDelete();
        const retryRun = () => {};
        return (
          <ErrorBoundary>
            <ConfirmDialog destructive onConfirm={handleDelete} />
            <button onClick={() => controller.abort()}>Stop</button>
            <button onClick={retryRun}>Retry</button>
          </ErrorBoundary>
        );
      }
    `,
  });

  try {
    const report = auditProject(dir);
    assert.equal(report.score, 100);
    assert.equal(report.grade, 'A');
    assert.equal(report.summary.passed, 10);
    assert.equal(report.summary.failed, 0);
    assert.equal(report.summary.criticalMissing, 0);
    for (const f of report.findings) {
      assert.equal(f.status, 'pass', `Expected ${f.id} to pass`);
      assert.ok(f.evidence.length > 0);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('ignores node_modules and .next build artifacts', () => {
  const dir = makeTempProject({
    'src/index.tsx': 'export const App = () => <div>Plain UI</div>;\n',
    'node_modules/fake-pkg/index.js': 'export const auditLog = true; export const hitl = true;\n',
    '.next/server/app.js': 'const toolCalls = []; const costCap = 10;\n',
  });

  try {
    const report = auditProject(dir);
    assert.equal(report.filesScanned, 1);
    assert.equal(report.score, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('formatters include score, findings, and loopkitui.com link', () => {
  const dir = makeTempProject({
    'src/Trace.tsx': 'export const AgentTrace = ({ toolCalls }) => <pre>{JSON.stringify(toolCalls)}</pre>;\n',
  });

  try {
    const report = auditProject(dir);
    const text = formatTextReport(report);
    const md = formatMarkdownReport(report);

    assert.match(text, /Trust Score: 12\/100/);
    assert.match(text, /https:\/\/loopkitui\.com/);
    assert.match(md, /\| PASS \| critical \| \*\*Execution Trace/);
    assert.match(md, /https:\/\/loopkitui\.com/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('scoreToGrade maps boundaries accurately', () => {
  assert.equal(scoreToGrade(95), 'A');
  assert.equal(scoreToGrade(90), 'A');
  assert.equal(scoreToGrade(75), 'B');
  assert.equal(scoreToGrade(60), 'C');
  assert.equal(scoreToGrade(40), 'D');
  assert.equal(scoreToGrade(39), 'F');
});

test('CLI outputs valid JSON and enforces --min-score and --strict exit codes', () => {
  const dir = makeTempProject({
    'src/App.tsx': 'export const App = ({ auditLog }) => <div>{auditLog}</div>;\n',
  });

  try {
    const raw = execFileSync(process.execPath, [CLI_PATH, dir, '--json'], {
      encoding: 'utf8',
    });
    const parsed = JSON.parse(raw);
    assert.equal(parsed.score, 12);
    assert.equal(parsed.summary.passed, 1);

    let failedWithMinScore = false;
    try {
      execFileSync(process.execPath, [CLI_PATH, dir, '--min-score', '50'], {
        stdio: 'pipe',
      });
    } catch (err) {
      failedWithMinScore = err.status === 1;
    }
    assert.equal(failedWithMinScore, true);

    let failedWithStrict = false;
    try {
      execFileSync(process.execPath, [CLI_PATH, dir, '--strict'], {
        stdio: 'pipe',
      });
    } catch (err) {
      failedWithStrict = err.status === 1;
    }
    assert.equal(failedWithStrict, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('CLI returns exit code 2 for nonexistent directory', () => {
  let exitCode = 0;
  try {
    execFileSync(process.execPath, [CLI_PATH, '/nonexistent-dir-loopkit-12345'], {
      stdio: 'pipe',
    });
  } catch (err) {
    exitCode = err.status;
  }
  assert.equal(exitCode, 2);
});
