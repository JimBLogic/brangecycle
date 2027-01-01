import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const fixtureName = 'fixtures/public-macro-2026-12-28.json.gz';
const auditFiles = ['test_verify_public_score.py', 'test-unchanged-native-readback.mjs', 'verify-public-score.py', fixtureName];
const baseChecks = ['test', 'typecheck', 'lint', 'history:check', 'build'];
const checksum = file => createHash('sha256').update(readFileSync(file)).digest('hex');

export function releasePlan(args, root = projectRoot, env = process.env) {
  const settings = { siteOnly: false, verificationDir: null };
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--site-only' && !settings.siteOnly) settings.siteOnly = true;
    else if (args[i] === '--verification-dir' && !settings.verificationDir && args[i + 1] && !args[i + 1].startsWith('-')) {
      settings.verificationDir = path.resolve(args[++i]);
    } else throw Error(`Invalid or duplicate release gate option: ${args[i]}`);
  }
  if (settings.siteOnly && settings.verificationDir) throw Error('Choose full verification or --site-only, not both.');
  const verificationDir = settings.verificationDir ?? path.resolve(root, '../verification');
  const npmCli = env.npm_execpath;
  if (!npmCli || !existsSync(npmCli)) throw Error('Start through npm run release:check (dependencies must already be installed).');
  const checks = baseChecks.map(name => ({ name, command: process.execPath, args: [npmCli, 'run', name] }));
  if (!settings.siteOnly) {
    for (const file of auditFiles) {
      if (!existsSync(path.join(verificationDir, file))) throw Error(`Missing independent verification file: ${file}. Use the full mirror or explicitly request --site-only.`);
    }
    const integrationSite = path.join(path.dirname(realpathSync(path.join(verificationDir, 'test-unchanged-native-readback.mjs'))), '../sites-current');
    if (!existsSync(integrationSite) || realpathSync(integrationSite) !== realpathSync(root)) throw Error('Independent integration script must resolve to this exact sites-current checkout.');
    const python = env.BRANGE_PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
    checks.push({ name: 'independent-historical-arithmetic', command: python, args: [path.join(root, 'scripts', 'verify-historical-lab.py')] });
    checks.push({ name: 'historical-window-sensitivity', command: python, args: [path.join(root, 'scripts', 'check-history-window-sensitivity.py')] });
    checks.push({ name: 'historical-verifier-adversarial', command: python, args: [path.join(root, 'scripts', 'test-verify-historical-lab.py')] });
    checks.push({ name: 'independent-public-arithmetic', command: python, args: [path.join(verificationDir, 'test_verify_public_score.py'), '-v'] });
    checks.push({ name: 'synthetic-unchanged-native-readback', command: process.execPath, args: ['--import', './tests/loader.mjs', path.join(verificationDir, 'test-unchanged-native-readback.mjs')] });
  }
  return { scope: settings.siteOnly ? 'SITE_ONLY' : 'FULL_OFFLINE_GATE', root, verificationDir, checks };
}

export function runChecks(plan, { spawn = spawnSync, now = Date.now, emit = console.log } = {}) {
  const results = [];
  for (const check of plan.checks) {
    const start = now();
    emit(`\nRELEASE CHECK: ${check.name}`);
    const result = spawn(check.command, check.args, {
      cwd: plan.root, shell: false, stdio: 'inherit', timeout: 600_000,
      env: { ...process.env, CI: 'true', npm_config_offline: 'true', WRANGLER_SEND_METRICS: 'false', CLOUDFLARE_CF_FETCH_ENABLED: 'false', PYTHONDONTWRITEBYTECODE: '1' },
    });
    const passed = !result.error && result.status === 0;
    results.push({ name: check.name, status: passed ? 'PASS' : 'FAIL', elapsedMs: now() - start, exitCode: result.status ?? null,
      ...(result.error ? { error: result.error.code ?? 'SPAWN_ERROR' } : {}), ...(result.signal ? { signal: result.signal } : {}) });
    if (!passed) break;
  }
  for (const check of plan.checks.slice(results.length)) results.push({ name: check.name, status: 'NOT_RUN' });
  const failed = results.some(x => x.status !== 'PASS');
  return { status: failed ? 'FAIL' : plan.scope === 'SITE_ONLY' ? 'PASS_SITE_ONLY' : 'PASS_FULL_OFFLINE_GATE', results };
}

function main() {
  try {
    const plan = releasePlan(process.argv.slice(2));
    const evidence = { schema: 'brangecycle-release-gate-v1', scope: plan.scope, node: process.version,
      platform: process.platform, packageSha256: checksum(path.join(plan.root, 'package.json')),
      lockfileSha256: checksum(path.join(plan.root, 'pnpm-lock.yaml')),
      historicalReportSha256: checksum(path.join(plan.root, 'lib/historical-lab-report.json')),
      historicalFixtureSha256: checksum(path.join(plan.root, 'evidence/history-lab/public-edition-20261228.json.gz')),
      historicalVerifierSha256: checksum(path.join(plan.root, 'scripts/verify-historical-lab.py')),
      historicalVerifierTestsSha256: checksum(path.join(plan.root, 'scripts/test-verify-historical-lab.py')),
      historicalWindowSensitivitySha256: checksum(path.join(plan.root, 'scripts/check-history-window-sensitivity.py')),
      ...(plan.scope === 'FULL_OFFLINE_GATE' ? { fixtureSha256: checksum(path.join(plan.verificationDir, fixtureName)), independentFilesSha256: Object.fromEntries(auditFiles.filter(file => file !== fixtureName).map(file => [file, checksum(path.join(plan.verificationDir, file))])) } : {}),
      limitations: 'Local checks only; no provider collection, deployment, scheduled-run proof, live data validation or mirror parity assertion.' };
    const result = runChecks(plan);
    console.log(`RELEASE_GATE ${JSON.stringify({ ...evidence, ...result })}`);
    process.exitCode = result.status === 'FAIL' ? 1 : 0;
  } catch (error) {
    console.error(`RELEASE_GATE ${JSON.stringify({ schema: 'brangecycle-release-gate-v1', status: 'FAIL_PREFLIGHT', reason: error.message })}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
