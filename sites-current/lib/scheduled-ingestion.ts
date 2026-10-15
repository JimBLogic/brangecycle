import {Store} from '../db/store';
import {checkEconomy} from './jobs';
import {dailyKey,madridHour} from './economics/clock';
// Internal Worker event only. No public URL, secret, or visitor identity needed.
// Hosting must provision a Cron Trigger and bind the same D1 database.
export async function scheduledIngestion(scheduledTime:number,db:D1Database,run=checkEconomy){
 const date=new Date(scheduledTime),hour=madridHour(date);
 if(![9,12,18].includes(hour))return {status:'OUTSIDE_WINDOW'};
 return run(new Store(db),dailyKey(date));
}
