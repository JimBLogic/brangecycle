import test from 'node:test';import assert from 'node:assert/strict';import {readResponse} from '../lib/http.ts';
test('GET conditional reads accept compressed weak tags, validator lists and wildcard',async()=>{
 const value={snapshot:'fixture-only',score:null},first=await readResponse(new Request('https://example.test'),value);const tag=first.headers.get('etag');
 for(const validator of ['W/'+tag,'"different", W/'+tag,'*']){const r=await readResponse(new Request('https://example.test',{headers:{'if-none-match':validator}}),value);assert.equal(r.status,304);assert.equal(await r.text(),'');}
});
test('a changed JSON representation never gets a stale weak 304',async()=>{
 const first=await readResponse(new Request('https://example.test'),{value:1});
 for(const validator of ['W/'+first.headers.get('etag'),'"other,opaque-tag"','invalid tag']){const r=await readResponse(new Request('https://example.test',{headers:{'if-none-match':validator}}),{value:2});assert.equal(r.status,200);assert.deepEqual(await r.json(),{value:2});}
});
