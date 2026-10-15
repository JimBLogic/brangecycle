import test from 'node:test';
import assert from 'node:assert/strict';
import {searchSignals} from '../lib/signal-search.ts';
const keys=q=>searchSignals(q).map(s=>s.key);
test('all visible Spanish and English search suggestions return relevant series',()=>{
 for(const [q,key] of [['M2','m2'],['Crédito','creditSpread'],['credito','creditSpread'],['Inflación','cpi'],['inflacion','cpi'],['Oro','gold'],['Gold','gold'],['BTC','bitcoin'],['Credit','creditSpread'],['Inflation','cpi']])assert.ok(keys(q).includes(key),q);
});
test('search supports aliases, punctuation, mixed languages and separate words',()=>{
 for(const [q,key] of [[' IPC ','cpi'],['S&P 500','sp500'],['SP500','sp500'],['PIB real','realGdpGrowth'],['precio bitcoin','bitcoin'],['economia real','industrialProduction'],['crédito tesoro','treasury10y']])assert.ok(keys(q).includes(key),q);
});
test('family filters constrain results and clearing restores complete catalogue',()=>{
 assert.equal(searchSignals('').length,20);
 assert.ok(searchSignals('','Credit').every(s=>s.group==='Credit'));
 assert.equal(searchSignals('bitcoin','Credit').length,0);
 assert.deepEqual(keys('xyznotfound'),[]);
 assert.ok(keys('bitcoin').includes('bitcoin'));
});
