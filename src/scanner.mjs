import fs from 'node:fs';
import path from 'node:path';
import { AUDIT_RULES } from './rules.mjs';

export const DEFAULT_IGNORE_DIRS = new Set([
  'node_modules',
  '.git',
  '.next',
  '.nuxt',
  '.svelte-kit',
  '.turbo',
  '.vercel',
  'dist',
  'build',
  'out',
  'coverage',
  '.cache',
]);

export const SCAN_EXTENSIONS = new Set([
  '.tsx',
  '.jsx',
  '.ts',
  '.js',
  '.mjs',
  '.cjs',
]);

const MAX_FILE_BYTES = 512 * 1024; // 512 KB cap per source file
const MAX_EVIDENCE_PER_RULE = 5;

/**
 * Detect React / Next.js metadata from package.json if present.
 */
export function detectFramework(rootDir) {
  const pkgPath = path.join(rootDir, 'package.json');
  const info = {
    hasPackageJson: false,
    name: path.basename(rootDir),
    frameworks: [],
  };

  if (!fs.existsSync(pkgPath)) {
    return info;
  }

  try {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
    info.hasPackageJson = true;
    if (pkg.name) info.name = pkg.name;
    const deps = {
      ...(pkg.dependencies || {}),
      ...(pkg.devDependencies || {}),
      ...(pkg.peerDependencies || {}),
    };
    if (deps.next) info.frameworks.push(`next@${deps.next}`);
    if (deps.react) info.frameworks.push(`react@${deps.react}`);
    if (deps.ai || deps['@ai-sdk/react']) info.frameworks.push('vercel-ai-sdk');
    if (deps['@anthropic-ai/sdk']) info.frameworks.push('anthropic-sdk');
    if (deps.openai) info.frameworks.push('openai-sdk');
  } catch {
    // Ignore malformed package.json
  }

  return info;
}

/**
 * Recursively collect scannable source files.
 */
export function collectFiles(rootDir, extraIgnore = []) {
  const ignoreSet = new Set([...DEFAULT_IGNORE_DIRS, ...extraIgnore]);
  const results = [];

  function walk(currentDir) {
    let entries;
    try {
      entries = fs.readdirSync(currentDir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (ignoreSet.has(entry.name)) continue;
        walk(path.join(currentDir, entry.name));
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (!SCAN_EXTENSIONS.has(ext)) continue;
        const fullPath = path.join(currentDir, entry.name);
        try {
          const stat = fs.statSync(fullPath);
          if (stat.size <= MAX_FILE_BYTES) {
            results.push(fullPath);
          }
        } catch {
          // Skip unreadable files
        }
      }
    }
  }

  walk(rootDir);
  results.sort();
  return results;
}

/**
 * Compute letter grade from numeric score (0..100).
 */
export function scoreToGrade(score) {
  if (score >= 90) return 'A';
  if (score >= 75) return 'B';
  if (score >= 60) return 'C';
  if (score >= 40) return 'D';
  return 'F';
}

/**
 * Audit a React / Next.js project directory against the 10 AI-agent trust patterns.
 */
export function auditProject(targetDir, options = {}) {
  const rootDir = path.resolve(targetDir);
  if (!fs.existsSync(rootDir)) {
    throw new Error(`Target path does not exist: ${rootDir}`);
  }
  const stat = fs.statSync(rootDir);
  if (!stat.isDirectory()) {
    throw new Error(`Target path is not a directory: ${rootDir}`);
  }

  const rules = options.rules || AUDIT_RULES;
  const framework = detectFramework(rootDir);
  const files = collectFiles(rootDir, options.ignore || []);

  // Pre-read file contents with line arrays
  const parsedFiles = files.map((filePath) => {
    const content = fs.readFileSync(filePath, 'utf8');
    return {
      filePath,
      relPath: path.relative(rootDir, filePath),
      lines: content.split(/\r?\n/),
      content,
    };
  });

  const totalWeight = rules.reduce((acc, r) => acc + r.weight, 0);
  let earnedWeight = 0;

  const findings = rules.map((rule) => {
    const evidence = [];

    for (const file of parsedFiles) {
      if (evidence.length >= MAX_EVIDENCE_PER_RULE) break;

      // Fast check on whole file before line-by-line scan
      const matchedInFile = rule.patterns.some((re) => re.test(file.content));
      if (!matchedInFile) continue;

      for (let idx = 0; idx < file.lines.length; idx++) {
        const line = file.lines[idx];
        const hit = rule.patterns.find((re) => re.test(line));
        if (hit) {
          const match = line.match(hit);
          evidence.push({
            file: file.relPath,
            line: idx + 1,
            match: match ? match[0] : '',
            snippet: line.trim().slice(0, 120),
          });
          if (evidence.length >= MAX_EVIDENCE_PER_RULE) break;
        }
      }
    }

    const passed = evidence.length > 0;
    if (passed) {
      earnedWeight += rule.weight;
    }

    return {
      id: rule.id,
      name: rule.name,
      severity: rule.severity,
      weight: rule.weight,
      category: rule.category,
      status: passed ? 'pass' : 'fail',
      description: rule.description,
      remediation: rule.remediation,
      reference: rule.reference,
      evidence,
    };
  });

  const score = totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 0;
  const passedCount = findings.filter((f) => f.status === 'pass').length;
  const failedCount = findings.length - passedCount;
  const criticalMissing = findings.filter(
    (f) => f.status === 'fail' && f.severity === 'critical'
  ).length;

  return {
    tool: 'loopkit-agent-audit',
    version: '1.0.0',
    target: rootDir,
    project: framework.name,
    frameworks: framework.frameworks,
    filesScanned: parsedFiles.length,
    score,
    grade: scoreToGrade(score),
    summary: {
      total: findings.length,
      passed: passedCount,
      failed: failedCount,
      criticalMissing,
    },
    findings,
    resources: {
      patternsLibrary: 'https://loopkitui.com',
      mcpEndpoint: 'https://loopkitui.com/api/mcp',
    },
  };
}

/**
 * Format report as human-readable terminal text.
 */
export function formatTextReport(report) {
  const lines = [];
  lines.push(`loopkit-agent-audit v${report.version}`);
  lines.push(`Project: ${report.project} (${report.target})`);
  if (report.frameworks.length > 0) {
    lines.push(`Detected: ${report.frameworks.join(', ')}`);
  }
  lines.push(`Files scanned: ${report.filesScanned}`);
  lines.push(
    `Trust Score: ${report.score}/100 (Grade ${report.grade}) — ${report.summary.passed}/${report.summary.total} patterns found, ${report.summary.criticalMissing} critical missing`
  );
  lines.push('');

  for (const f of report.findings) {
    const icon = f.status === 'pass' ? '[PASS]' : '[FAIL]';
    const sev = f.severity.toUpperCase().padEnd(8);
    lines.push(`${icon} ${sev} ${f.name} (${f.id})`);
    if (f.status === 'pass') {
      const first = f.evidence[0];
      lines.push(`       Evidence: ${first.file}:${first.line} (${first.match})`);
    } else {
      lines.push(`       Fix: ${f.remediation}`);
    }
  }

  lines.push('');
  lines.push(
    `Production-ready AI agent UI patterns (approvals, audit timelines, swarm controls): ${report.resources.patternsLibrary}`
  );
  return lines.join('\n');
}

/**
 * Format report as Markdown.
 */
export function formatMarkdownReport(report) {
  const lines = [];
  lines.push(`# AI Agent Trust Audit — ${report.project}`);
  lines.push('');
  lines.push(
    `**Score:** ${report.score}/100 (Grade **${report.grade}**) | **Passed:** ${report.summary.passed}/${report.summary.total} | **Critical Missing:** ${report.summary.criticalMissing} | **Files Scanned:** ${report.filesScanned}`
  );
  if (report.frameworks.length > 0) {
    lines.push(`**Detected Stack:** ${report.frameworks.join(', ')}`);
  }
  lines.push('');
  lines.push('| Status | Severity | Pattern | Evidence / Remediation |');
  lines.push('|---|---|---|---|');

  for (const f of report.findings) {
    const status = f.status === 'pass' ? 'PASS' : 'FAIL';
    const detail =
      f.status === 'pass'
        ? `\`${f.evidence[0].file}:${f.evidence[0].line}\` (\`${f.evidence[0].match}\`)`
        : f.remediation;
    lines.push(`| ${status} | ${f.severity} | **${f.name}** (\`${f.id}\`) | ${detail} |`);
  }

  lines.push('');
  lines.push(
    `> Looking for ready-to-drop React/Next.js components for approval gates, audit timelines, and agent controls? See [Loopkit UI](${report.resources.patternsLibrary}).`
  );
  return lines.join('\n');
}
