import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';

const read=file=>fs.readFileSync(file,'utf8');
const manifest=JSON.parse(read('package.json'));
const workflow=read('.github/workflows/brangecycle-manual-qa.yml');
const installer=read('scripts/install-pnpm.sh');
const report=read('scripts/pnpm-install.mjs');
const workspace=read('pnpm-workspace.yaml');

test('pnpm CLI patched release matches declared package manager and Github Actions runner',()=>{
 assert.equal(manifest.packageManager,'pnpm@11.28.5');
 assert.match(workflow,/version: "11\.28\.5"/);
 assert.match(installer,/required_pnpm_version=/);
 assert.match(installer,/pnpm_version.*required_pnpm_version/);
 assert.match(installer,/PNPM_REQUIRED_VERSION=/);
 assert.match(installer,/seed\.pnpm_version === process\.env\.PNPM_REQUIRED_VERSION/);
 assert.ok(installer.indexOf('if [[ "${SITES_ENV_READY:-}" != "1" ]]') < installer.indexOf('required_pnpm_version='),
  'Sites must bootstrap private Node environment before package manager check');
 assert.ok(installer.indexOf('for tool in flock timeout node') < installer.indexOf('required_pnpm_version='),
  'Node executable must be checked before use');
 assert.doesNotMatch(installer,/pnpm_version.*11\.25\.0/);
 assert.match(report,/package_manager: JSON\.parse\(readFileSync\("package\.json"/);
});

test('Sites bootstrap reads actual packageManager using Node without using a stale hardcoded version',()=>{
 const s=installer.match(/^required_pnpm_version="\$\(node -p "([^"]+)" "\$\{script_dir\}\/\.\.\/package\.json"\)"/m);
 assert.ok(s,'expected quoted node -p extractor');
 // Test extracted code exactly as shipped in bash; its Node expression must parse semver correctly.
 const output=execFileSync(process.execPath,['-p',s[1],'package.json'],{encoding:'utf8'}).trim();
 assert.equal(output,'11.28.5');
});

test('current GitHub Actions dependencies are pinned to immutable upstream action commits',()=>{
 const matches=[...workflow.matchAll(/\buses:\s*(actions\/checkout|actions\/setup-node|pnpm\/action-setup)@([^\s]+)/g)];
 assert.equal(matches.length,3);
 for(const match of matches)assert.match(match[2],/^[a-f0-9]{40}$/,match[1]);
 assert.match(workflow,/node-version: "24"/);
 assert.match(workflow,/package-manager-cache: false/);
 assert.match(workflow,/permissions:\n  contents: read/);
 assert.match(workflow,/persist-credentials: false/);
 assert.doesNotMatch(workflow,/\bschedule:/);
 assert.doesNotMatch(workflow,/\bpush:\s*\n\s*branches:\s*\n\s*- main/);
});

test('dependency audit does not broadly hide vulnerabilities or accidentally waive production exposure',()=>{
 assert.match(workflow,/pnpm audit --prod --audit-level low/);
 assert.match(workflow,/pnpm audit --audit-level low --ignore GHSA-vfj7-8cjw-p6xm/);
 assert.equal((workflow.match(/\s--ignore\sGHSA-/g)||[]).length,1);
 assert.match(workflow,/docs\/SECURITY_DEPENDENCIES_20261015.md/);
 assert.ok(!fs.existsSync('.npmrc'),'old npmrc audit=false suppressor must be absent');
});

test('pnpm keeps registry age threshold, locked-package verification and approved lifecycle scripts',()=>{
 assert.match(workspace,/minimumReleaseAge: 10080/);
 assert.match(workspace,/trustLockfile: false/);
 assert.match(workspace,/strictDepBuilds: true/);
 assert.match(workspace,/allowBuilds:/);
 assert.match(workflow,/pnpm install --frozen-lockfile/);
 assert.match(workspace,/blockExoticSubdeps: true|trustLockfile: false/);
});
