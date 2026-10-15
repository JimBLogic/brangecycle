import test from 'node:test';import assert from 'node:assert/strict';import {readJobMode,JobRequestError} from '../lib/job-request.ts';
const request=body=>new Request('https://example.test/api/jobs/check',{method:'POST',body});
test('private job body permits only explicit supported modes and object input',async()=>{
 assert.equal(await readJobMode(request('')),'daily');assert.equal(await readJobMode(request('{"mode":"bitcoin"}')),'bitcoin');
 for(const text of ['[]','null','1','invalid','{"mode":"fake"}','{"url":"https://evil.test"}','{"__proto__":{}}','{"mode":true}'])await assert.rejects(()=>readJobMode(request(text)),e=>e instanceof JobRequestError&&e.status===400);
});
test('job reader bounds streamed byte count without trusting Content-Length',async()=>{
 let cancelled=false;const stream=new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('x'.repeat(1025)));},cancel(){cancelled=true;}});
 const r=new Request('https://example.test',{method:'POST',body:stream,duplex:'half'});
 await assert.rejects(()=>readJobMode(r),e=>e.status===413);assert.equal(cancelled,true);
 await assert.rejects(()=>readJobMode(request('é'.repeat(600))),e=>e.status===413);
});
test('job reader rejects invalid UTF-8 and declared oversized payloads before work',async()=>{
 await assert.rejects(()=>readJobMode(request(new Uint8Array([0xff,0xfe]))),e=>e.status===400);
 await assert.rejects(()=>readJobMode(new Request('https://example.test',{method:'POST',headers:{'content-length':'2048'},body:'{}'})),e=>e.status===413);
});
