import type {ChangeEvent} from './economics/types';
import {publicSeries} from './public-series';

export const COMPARISON_SIZE = 50;
export type RadarComparisonPage = {
  before: string;
  after: string;
  offset: number;
  total: number;
  hasMore: boolean;
  events: ChangeEvent[];
};

// The browser sends edition IDs only. Watchlist choices stay on this device.
export async function readRadarComparison(before:string,after:string,offset:number,signal:AbortSignal):Promise<RadarComparisonPage> {
  const params=new URLSearchParams({before,after,offset:String(offset)});
  const response=await fetch('/api/compare?'+params,{signal});
  if(!response.ok)throw new Error(response.status===404?'EDITION_NOT_FOUND':'READ_FAILED');
  const page=await response.json() as RadarComparisonPage;
  if(page.before!==before||page.after!==after||page.offset!==offset||
     !Number.isSafeInteger(page.total)||page.total<offset||!Array.isArray(page.events)||
     page.events.length!==Math.min(COMPARISON_SIZE,page.total-offset)||
     page.hasMore!==(page.total>offset+COMPARISON_SIZE)||
     page.events.some(event=>!event.seriesId||!publicSeries(event.seriesId)||
       event.previousSnapshotId!==before||event.snapshotId!==after)){
    throw new Error('INVALID_COMPARISON');
  }
  return page;
}
