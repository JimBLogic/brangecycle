import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { releasePlan, runChecks } from '../scripts/release-check.mjs';

test('release gate stops on first failed stage and does not claim unrun checks', () => {
  const checks = ['test', 'typecheck', 'lint', 'build'].map(name => ({ name, command: 'fake', args: [] }));
  const calls = [];
  const result = runChecks({ scope: 'FULL_OFFLINE_GATE', root: '.', checks }, { emit: () => {}, spawn: () => { calls.push(1); return { status: calls.length === 2 ? 2 : 0 }; } });
  assert.equal(result.status, 'FAIL');
  assert.deepEqual(result.results.map(x => x.status), ['PASS', 'FAIL', 'NOT_RUN', 'NOT_RUN']);
  assert.equal(calls.length, 2);
});

test('successful gate identifies its real scope; signal and timeout fail', () => {
  const plan = { scope: 'SITE_ONLY', root: '.', checks: [{ name: 'test', command: 'fake', args: [] }] };
  assert.equal(runChecks(plan, { emit() {}, spawn: () => ({ status: 0 }) }).status, 'PASS_SITE_ONLY');
  assert.equal(runChecks({ ...plan, scope: 'FULL_OFFLINE_GATE' }, { emit() {}, spawn: () => ({ status: 0 }) }).status, 'PASS_FULL_OFFLINE_GATE');
  for (const result of [{status: null, signal:'SIGTERM'}, {status: null, error:{code:'ETIMEDOUT'}}]) {
    assert.equal(runChecks(plan, { emit() {}, spawn: () => result }).status, 'FAIL');
  }
});

test('preflight rejects ambiguous and unknown options before invoking anything', () => {
  for (const args of [['--site-only','--verification-dir','.'],['--site-only','--site-only'],['--verification-dir'],['--skip-build']]) {
    assert.throws(() => releasePlan(args));
  }
});


test('full preflight binds the integration to this checkout and fails for missing evidence', t => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), 'brange-release-test-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const root = path.join(tmp, 'sites-current');
  const alternate = path.join(tmp, 'another-checkout');
  const verification = path.join(tmp, 'verification');
  for (const dir of [root, alternate, path.join(verification, 'fixtures')]) mkdirSync(dir, { recursive: true });
  const npm = path.join(tmp, 'npm-cli.js');
  writeFileSync(npm, '');
  const env = { npm_execpath: npm };
  assert.throws(() => releasePlan([], root, env), /Missing independent verification file/);
  for (const file of ['test_verify_public_score.py', 'test-unchanged-native-readback.mjs', 'verify-public-score.py', 'fixtures/public-macro-2026-12-28.json.gz']) writeFileSync(path.join(verification, file), '');
  assert.equal(releasePlan([], root, env).scope, 'FULL_OFFLINE_GATE');
  assert.equal(releasePlan([], root, env).checks.length, 10);
  assert.deepEqual(releasePlan([], root, env).checks.slice(5).map(x => x.name), ['independent-historical-arithmetic', 'historical-window-sensitivity', 'historical-verifier-adversarial', 'independent-public-arithmetic', 'synthetic-unchanged-native-readback']);
  assert.throws(() => releasePlan(['--verification-dir', verification], alternate, env), /exact sites-current checkout/);
  assert.equal(releasePlan(['--site-only'], alternate, env).checks.length, 5);
});
