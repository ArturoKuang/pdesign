#!/usr/bin/env bun
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, '..');
const verifier = join(repoRoot, 'skills/pdesign/scripts/ui-verify.mjs');
const measurer = join(repoRoot, 'skills/pdesign-taste/scripts/measure.mjs');
const badFixture = join(__dirname, 'fixtures/bad-motion-mobile.html');
const goodFixture = join(__dirname, 'fixtures/good-motion-mobile.html');
const tasteTemplate = join(repoRoot, 'skills/pdesign-taste/assets/canvas/index.html');
const goodTasteFixture = join(__dirname, 'fixtures/good-taste-canvas.html');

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

console.log('1/5 Running bad-motion-mobile.html with --strict-tokens --strict-motion...');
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

console.log('2/5 Running bad-motion-mobile.html with --strict-tokens ONLY (backward-compat)...');
{
  const { status, report } = runVerifier([badFixture, '--strict-tokens']);
  assert(status === 0, `Expected exit 0 without --strict-motion, got ${status}. Violations: ${JSON.stringify(report.runs.flatMap((r) => r.violations))}`);
  assert(report.summary.motionViolations === 0, `Expected 0 motion violations when flag omitted`);
  console.log('   PASS — backward-compatible when --strict-motion is omitted.');
}

console.log('3/5 Running good-motion-mobile.html with --strict-tokens --strict-motion --auto-probe --states populated,extreme...');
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

const tmpOut = mkdtempSync(join(tmpdir(), 'pdesign-taste-test-'));
try {
  console.log('4/5 Running pdesign-taste measure.mjs check on starter template (intentional FAIL)...');
  {
    const outDir = join(tmpOut, 'template');
    const res = spawnSync('bun', [measurer, 'check', tasteTemplate, outDir], { encoding: 'utf8' });
    assert(res.status === 1, `Expected exit 1 on unedited template, got ${res.status}\nSTDOUT:\n${res.stdout}\nSTDERR:\n${res.stderr}`);
    assert(res.stdout.includes('template placeholders'), `Expected placeholder failure in output:\n${res.stdout}`);
    assert(res.stdout.includes('No “Application · …” piece'), `Expected missing Application piece in output:\n${res.stdout}`);
    console.log('   PASS — measure.mjs check caught starter template placeholders & missing Application piece under Bun.');
  }

  console.log('5/5 Running pdesign-taste measure.mjs check on good-taste-canvas.html (Bun + Node)...');
  for (const runtime of ['bun', 'node']) {
    const outDir = join(tmpOut, `good-${runtime}`);
    const res = spawnSync(runtime, [measurer, 'check', goodTasteFixture, outDir], { encoding: 'utf8' });
    assert(res.status === 0, `Expected exit 0 under ${runtime}, got ${res.status}\nSTDOUT:\n${res.stdout}\nSTDERR:\n${res.stderr}`);
    assert(res.stdout.includes('No problems.'), `Expected "No problems." under ${runtime}:\n${res.stdout}`);
    assert(existsSync(join(outDir, 'palette.png')) && existsSync(join(outDir, 'application.png')), `Expected 1:1 solo PNGs generated under ${runtime}`);
  }
  console.log('   PASS — measure.mjs check passed with 0 problems and generated 1:1 PNGs under both Bun and Node.');
} finally {
  rmSync(tmpOut, { recursive: true, force: true });
}

console.log('\nAll pdesign v2.2 regression tests passed.');
