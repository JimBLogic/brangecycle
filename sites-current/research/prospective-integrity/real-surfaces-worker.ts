/** Disposable local Workerd harness; not a deployed route. */
import {GET as health} from '../../app/api/health/route';
import {GET as data,POST as post,recoverPartialEdition} from '../../lib/macro-core/app/api/data/route';
import {inspectNativeMacro,checkNativeMacro} from '../../lib/native-macro-job';
import {sealSnapshot} from '../../../research/prospective-integrity/reader/lib/prospective-snapshot-proof';
import {madridRefreshWindow} from '../../lib/macro-core/lib/daily-refresh.mjs';
import {SOURCE_POLICY_VERSION} from '../../lib/macro-core/lib/snapshot-policy.mjs';
export default {async fetch(request:Request,env:{DB:D1Database}){
 const db=env.DB;
 const path=new URL(request.url).pathname;
 if(path==='/init'){
  const at=new Date(madridRefreshWindow(Date.now())+120000).toISOString();
  const start=new Date(Date.parse(at)-60000).toISOString(),finish=new Date(Date.parse(at)+60000).toISOString();
  const row={id:'current',requested_at:at,refresh_mode:'daily',regime:'mixed-transition',scores_json:'{"composite":null}',metrics_json:JSON.stringify({series:{m2:[{date:at.slice(0,10),value:100}]},latest:{m2:{date:at.slice(0,10),value:100}},freshness:[],bitcoin:{}}),provenance_json:JSON.stringify({sourcePolicyVersion:SOURCE_POLICY_VERSION,modelStatus:'withheld',availableWeight:.14,persistence:'ready'}),created_at:at};
  await db.prepare('INSERT INTO macro_snapshots VALUES(?,?,?,?,?,?,?,?)').bind(...Object.values(row)).run();
  await db.prepare('INSERT INTO macro_refresh_attempts VALUES(?,?,?,?,?,?,?,?)').bind('attempt',start,finish,'published','daily',at,at,null).run();
  await db.prepare('INSERT INTO macro_refresh_integrity_activation VALUES(1,?)').bind(start).run();
  await db.prepare('INSERT INTO macro_refresh_integrity_receipts VALUES(?,?,?,?,?,?,?,?)').bind('attempt',1,row.id,at,await sealSnapshot(row),null,null,'committed').run();
  return Response.json({status:'seeded'});
 }
 if(path==='/health')return health();
 if(path==='/data')return data(new Request('https://fixture.invalid/api/macro/data'));
 if(path==='/post')return post(new Request('https://fixture.invalid/api/macro/data',{method:'POST'}));
 if(path==='/inspect')return Response.json(await inspectNativeMacro());
 if(path==='/check')return Response.json(await checkNativeMacro());
 if(path==='/recover')return recoverPartialEdition(request);
 return new Response('not found',{status:404});
}};
