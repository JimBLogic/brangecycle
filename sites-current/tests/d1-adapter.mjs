import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
export class LocalD1 {
 constructor(){this.db=new DatabaseSync(':memory:');this.writes=0;this.reads=0;for(const p of readdirSync('drizzle').filter(p=>p.endsWith('.sql')))this.db.exec(readFileSync('drizzle/'+p,'utf8'));}
 prepare(sql){const owner=this;return {args:[],bind(...args){this.args=args;return this;},async first(){owner.reads++;return owner.db.prepare(sql).get(...this.args)??null;},async all(){owner.reads++;return {results:owner.db.prepare(sql).all(...this.args),success:true,meta:{changes:0}};},async run(){owner.writes++;const r=owner.db.prepare(sql).run(...this.args);return {success:true,meta:{changes:Number(r.changes)}};}};}
 async batch(statements){this.db.exec('BEGIN');try{const out=[];for(const s of statements)out.push(await s.run());this.db.exec('COMMIT');return out;}catch(e){this.db.exec('ROLLBACK');throw e;}}
 close(){this.db.close();}
}
