#!/usr/bin/env bun
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, '..');
const verifier = join(repoRoot, 'skills/pdesign/scripts/ui-verify.mjs');
const badFixture = join(__dirname, 'fixtures/bad-motion-mobile.html');
const goodFixture = join(__dirname, 'fixtures/good-motion-mobile.html');

function runVerifier(args) {
  const res = spawnSync('bun', [verifier, ...args], { encoding: 'utf8' });
  let json = null;
  try {
    json = JSON.parse(res.stdout);
  } catch (err) {
    throw new Error(`Failed to parse JSON output (exit ${res.status}):\nSTDOUT:\n${res.stdout}\nSTDERR:\n${res.stderr}`);
  }
  return { status: res.status, report: json };
}

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

const EXPECTED_BAD_CHECKS = [
  'motion-transition-all',
  'motion-layout-property',
  'motion-excessive-duration',
  'motion-scale-from-zero',
  'motion-reduced-motion-missing',
  'mobile-input-zoom',
  'mobile-unscoped-hover',
  'mobile-100vh-shell',
];

console.log('1/3 Running bad-motion-mobile.html with --strict-tokens --strict-motion...');
{
  const { status, report } = runVerifier([badFixture, '--strict-tokens', '--strict-motion']);
  const checks = new Set([
    ...report.staticViolations.map((v) => v.check),
    ...report.runs.flatMap((r) => r.violations.map((v) => v.check)),
  ]);
  assert(status === 1, `Expected exit 1 for bad fixture, got ${status}`);
  assert(report.summary.verdict === 'FAIL', `Expected FAIL verdict, got ${report.summary.verdict}`);
  for (const expected of EXPECTED_BAD_CHECKS) {
    assert(checks.has(expected), `Missing expected check "${expected}". Observed: ${[...checks].join(', ')}`);
  }
  console.log(`   PASS — caught all ${EXPECTED_BAD_CHECKS.length} expected motion/mobile violations.`);
}

console.log('2/3 Running bad-motion-mobile.html with --strict-tokens ONLY (backward-compat)...');
{
  const { status, report } = runVerifier([badFixture, '--strict-tokens']);
  assert(status === 0, `Expected exit 0 without --strict-motion, got ${status}. Violations: ${JSON.stringify(report.runs.flatMap((r) => r.violations))}`);
  assert(report.summary.motionViolations === 0, `Expected 0 motion violations when flag omitted`);
  console.log('   PASS — backward-compatible when --strict-motion is omitted.');
}

console.log('3/3 Running good-motion-mobile.html with --strict-tokens --strict-motion --auto-probe --states populated,extreme...');
{
  const { status, report } = runVerifier([
    goodFixture,
    '--strict-tokens',
    '--strict-motion',
    '--auto-probe',
    '--states', 'populated,extreme',
  ]);
  const allViolations = [
    ...report.staticViolations,
    ...report.runs.flatMap((r) => r.violations),
  ];
  assert(status === 0, `Expected exit 0 for good fixture, got ${status}. Violations: ${JSON.stringify(allViolations, null, 2)}`);
  assert(report.summary.verdict === 'PASS', `Expected PASS verdict, got ${report.summary.verdict}`);
  assert(report.summary.rung === 5, `Expected Rung 5, got Rung ${report.summary.rung}`);
  assert(report.summary.statesVerified === 2, `Expected 2 distinct states, got ${report.summary.statesVerified}`);
  assert(report.summary.totalViolations === 0, `Expected 0 violations, got ${report.summary.totalViolations}`);
  console.log('   PASS — Rung 5 PASS with 0 false positives across populated + extreme states on desktop & mobile.');
}

console.log('\nAll pdesign v2.1 ui-verify regression tests passed.');
