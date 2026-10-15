import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkSitesHandoff} from '../scripts/check-sites-handoff.mjs';

const read=(relative)=>fs.readFileSync(relative,'utf8');
const manifest=JSON.parse(read('handoff/sites-integration-manifest.json'));

test('handoff manifest points to valid portable files and preserves private Site source authority',()=>{
 const report=checkSitesHandoff();
 assert.equal(report.ok,true,report.errors.join('\n'));
 assert.ok(report.featureCount>=7);
 assert.ok(report.sourceFileCount>=15);
 assert.match(manifest.baseline.privateSites,/authoritative latest/);
 assert.equal(manifest.nonNegotiable.abcmReadOnly,true);
 assert.equal(manifest.nonNegotiable.noPublicUnauthenticatedWrites,true);
 assert.equal(manifest.nonNegotiable.noNewProviderWithoutRightsReview,true);
});

test('stacked PR order is unambiguous and never implies unreviewed main merge',()=>{
 assert.deepEqual(manifest.pullRequestOrder.map(i=>i.number),[2,3,4]);
 assert.ok(manifest.pullRequestOrder.every(i=>i.merge==='NO automatic merge'));
 assert.equal(manifest.nonNegotiable.doNotMergeMain,true);
});

test('new CoinGecko adapter is inert until future rights and owner approval',()=>{
 const quote=read('lib/bitcoin/reference-quotes.ts');
 assert.match(quote,/COINGECKO_COMMERCIAL_RIGHTS_UNVERIFIED/);
 assert.doesNotMatch(quote,/\bfetch\s*\(/);
 assert.doesNotMatch(quote,/\bprocess\.env\b/);
 const app=read('components/bitcoin-protocol-lab.tsx');
 assert.doesNotMatch(app,/\bfetch\s*\(|\buseEffect\s*\(|\blocalStorage\b|\bsessionStorage\b/);
});

test('feature flags never equate offline arithmetic with live network and economic data',()=>{
 const engine=manifest.features.find(x=>x.id==='bitcoin-math');
 const adapter=manifest.features.find(x=>x.id==='coingecko-mock');
 assert.match(engine.integration,/independent, read-only/);
 assert.match(adapter.integration,/DO NOT add live calls/);
 assert.match(read('docs/SITES_HANDOFF_PLAYBOOK.md'),/do not attempt a GitHub-to-Sites overwrite/i);
});
