#!/usr/bin/env node

import {
  auditProject,
  formatTextReport,
  formatMarkdownReport,
} from '../src/scanner.mjs';

const HELP = `loopkit-agent-audit — Audit React/Next.js apps for 10 AI-agent trust UI patterns.

Usage:
  loopkit-agent-audit [directory] [options]

Options:
  --format <text|md|json>   Output format (default: text)
  --json                    Shorthand for --format json
  --min-score <0-100>       Exit with code 1 if score is below threshold
  --strict                  Exit with code 1 if any critical pattern is missing
  --ignore <dir1,dir2>      Additional comma-separated directory names to ignore
  -h, --help                Show this help message
  -v, --version             Show version

Examples:
  loopkit-agent-audit .
  loopkit-agent-audit ./apps/web --format md
  loopkit-agent-audit . --min-score 70 --strict

Reference UI patterns: https://loopkitui.com`;

function parseArgs(argv) {
  const opts = {
    dir: '.',
    format: 'text',
    minScore: null,
    strict: false,
    ignore: [],
    help: false,
    version: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '-h' || arg === '--help') {
      opts.help = true;
    } else if (arg === '-v' || arg === '--version') {
      opts.version = true;
    } else if (arg === '--json') {
      opts.format = 'json';
    } else if (arg === '--strict') {
      opts.strict = true;
    } else if (arg === '--format') {
      const val = argv[++i];
      if (!val || !['text', 'md', 'json'].includes(val)) {
        throw new Error(`Invalid --format value: ${val || '(missing)'}. Use text, md, or json.`);
      }
      opts.format = val;
    } else if (arg === '--min-score') {
      const raw = argv[++i];
      const num = Number(raw);
      if (!Number.isFinite(num) || num < 0 || num > 100) {
        throw new Error(`Invalid --min-score value: ${raw}. Must be 0-100.`);
      }
      opts.minScore = num;
    } else if (arg === '--ignore') {
      const raw = argv[++i];
      if (!raw) throw new Error('Missing value for --ignore');
      opts.ignore.push(
        ...raw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      opts.dir = arg;
    }
  }

  return opts;
}

function main() {
  try {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.help) {
      console.log(HELP);
      process.exit(0);
    }
    if (opts.version) {
      console.log('1.0.0');
      process.exit(0);
    }

    const report = auditProject(opts.dir, { ignore: opts.ignore });

    if (opts.format === 'json') {
      console.log(JSON.stringify(report, null, 2));
    } else if (opts.format === 'md') {
      console.log(formatMarkdownReport(report));
    } else {
      console.log(formatTextReport(report));
    }

    let failedGate = false;
    if (opts.minScore !== null && report.score < opts.minScore) {
      failedGate = true;
    }
    if (opts.strict && report.summary.criticalMissing > 0) {
      failedGate = true;
    }

    process.exit(failedGate ? 1 : 0);
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(2);
  }
}

main();
