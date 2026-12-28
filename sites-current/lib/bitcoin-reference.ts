import {getBindings} from './macro-core/db/runtime';
import {PUBLIC_BTC_REFERENCE_ID,storedReference} from './macro-core/app/data/coinlore';

// Store the latest public reference independently of macro editions. Repeated
// or out-of-order pulls cannot overwrite a more recent market observation.
export async function saveBitcoinReference(raw:unknown,now=Date.now()){
  const quote=storedReference(raw,now);
  if(!quote)return false;
  const {db}=getBindings();
  const result=await db.prepare(`INSERT INTO bitcoin_quotes(id,checked_at,payload_json) VALUES(?,?,?)
    ON CONFLICT(id) DO UPDATE SET checked_at=excluded.checked_at,payload_json=excluded.payload_json
    WHERE CASE WHEN json_valid(bitcoin_quotes.payload_json)
      THEN COALESCE(json_extract(bitcoin_quotes.payload_json,'$.syncedAt'),'') < ?
      ELSE 1 END`)
    .bind(PUBLIC_BTC_REFERENCE_ID,quote.checkedAt,JSON.stringify(quote),quote.syncedAt)
    .run() as {success?:boolean;meta?:{changes?:number}};
  if(result?.success!==true)throw new Error('Public BTC reference write not acknowledged');
  return result.meta?.changes===1;
}

function readQuote(raw:string,now:number){
  try{return storedReference(JSON.parse(raw),now);}catch{return null;}
}

// Local, bounded reads only. Keep compatibility with snapshot-only releases.
export async function readBitcoinReference(now=Date.now()){
 let db:ReturnType<typeof getBindings>['db'];
 try{({db}=getBindings());}catch{return null;}
 let current:ReturnType<typeof readQuote>=null;
 try{
  const row=await db.prepare('SELECT payload_json AS quote FROM bitcoin_quotes WHERE id=?')
   .bind(PUBLIC_BTC_REFERENCE_ID).first<{quote:string}>();
  current=row?readQuote(row.quote,now):null;
 }catch{/* Historical compatibility remains usable if the independent read fails. */}
 try{
  const {results}=await db.prepare(`SELECT json_extract(metrics_json,'$.coinlore') AS quote
      FROM macro_snapshots WHERE requested_at BETWEEN ? AND ?
      AND CASE WHEN json_valid(metrics_json) THEN json_type(metrics_json,'$.coinlore')='object' ELSE 0 END
      ORDER BY requested_at DESC LIMIT 8`)
    .bind(new Date(now-36*3600000).toISOString(),new Date(now).toISOString())
    .all<{quote:string}>();
  return results.reduce((latest,row)=>{
   const quote=readQuote(row.quote,now);
   return quote&&(!latest||quote.syncedAt>latest.syncedAt)?quote:latest;
  },current);
 }catch{return current;}
}
