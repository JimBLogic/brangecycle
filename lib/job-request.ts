export class JobRequestError extends Error{constructor(message:string,public status:number){super(message);}}
/** Bound decoded input by transport bytes before any provider or D1 work. */
export async function readJobMode(request:Request):Promise<'daily'|'bitcoin'>{
 const declared=request.headers.get('content-length');if(declared!==null&&Number(declared)>1024)throw new JobRequestError('BODY_TOO_LARGE',413);
 const chunks:Uint8Array[]=[];let bytes=0;
 const reader=request.body?.getReader();
 if(reader)try{for(;;){const item=await reader.read();if(item.done)break;bytes+=item.value.byteLength;if(bytes>1024){await reader.cancel();throw new JobRequestError('BODY_TOO_LARGE',413);}chunks.push(item.value);}}finally{reader.releaseLock();}
 const body=new Uint8Array(bytes);let offset=0;for(const chunk of chunks){body.set(chunk,offset);offset+=chunk.byteLength;}
 let value:unknown;
 try{const text=new TextDecoder('utf-8',{fatal:true}).decode(body);value=text?JSON.parse(text):{};}catch{throw new JobRequestError('INVALID_JOB',400);}
 if(!value||typeof value!=='object'||Array.isArray(value))throw new JobRequestError('INVALID_JOB',400);
 const args=value as Record<string,unknown>;
 if(Object.keys(args).some(k=>k!=='mode')||!['daily','bitcoin',undefined].includes(args.mode as string|undefined))throw new JobRequestError('INVALID_JOB',400);
 return args.mode==='bitcoin'?'bitcoin':'daily';
}
