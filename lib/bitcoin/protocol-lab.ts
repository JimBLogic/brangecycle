/**
 * BrangeCycle Bitcoin Protocol Lab.
 *
 * Original, independently written arithmetic from public Bitcoin consensus
 * parameters; no copied Clark Moody implementation and no external feeds.
 *
 * IMPORTANT: theoretical issuance includes the unspendable genesis subsidy.
 * It is not a measure of circulating or economically spendable bitcoin.
 */
export const SATOSHIS_PER_BITCOIN=BigInt(100_000_000);
export const INITIAL_SUBSIDY_SATS=BigInt(50)*SATOSHIS_PER_BITCOIN;
export const BLOCKS_PER_HALVING=210_000;
const NONZERO_SUBSIDY_EPOCHS=33;
const MAX_ALLOWED_HEIGHT=100_000_000;

function safeHeight(value:number):number{
 if(!Number.isSafeInteger(value)||value<0||value>MAX_ALLOWED_HEIGHT)throw new RangeError('INVALID_BITCOIN_BLOCK_HEIGHT');
 return value;
}
function rateInMilliSats(rate:number|string):bigint{
 const raw=typeof rate==='number'?String(rate):rate.trim();
 if(!/^(?:0|[1-9]\d*)(?:\.\d{1,3})?$/.test(raw))throw new RangeError('INVALID_FEE_RATE');
 const [whole,fraction='']=raw.split('.');
 const scaled=BigInt(whole)*BigInt(1000)+BigInt(fraction.padEnd(3,'0')||'0');
 if(scaled===BigInt(0)||scaled>BigInt(100_000_000))throw new RangeError('INVALID_FEE_RATE');
 return scaled;
}

/** BTC block-subsidy schedule, deterministic and independent of exchange prices. */
export function subsidySats(height:number):bigint{
 const epoch=Math.floor(safeHeight(height)/BLOCKS_PER_HALVING);
 if(epoch>=NONZERO_SUBSIDY_EPOCHS)return BigInt(0);
 return INITIAL_SUBSIDY_SATS>>BigInt(epoch);
}

/** Sum of theoretical block subsidies from block 0 (genesis) through height, inclusive. */
export function scheduledIssuanceSatsThroughHeight(height:number):bigint{
 const h=safeHeight(height);
 let issued=BigInt(0);
 for(let epoch=0;epoch<NONZERO_SUBSIDY_EPOCHS;epoch++){
  const start=epoch*BLOCKS_PER_HALVING;
  if(h<start)break;
  const count=Math.min(BLOCKS_PER_HALVING,h-start+1);
  issued+=BigInt(count)*(INITIAL_SUBSIDY_SATS>>BigInt(epoch));
 }
 return issued;
}
export const MAX_SCHEDULED_ISSUANCE_SATS=Array.from({length:NONZERO_SUBSIDY_EPOCHS},(_,epoch)=>
  BigInt(BLOCKS_PER_HALVING)*(INITIAL_SUBSIDY_SATS>>BigInt(epoch))
).reduce((sum,v)=>sum+v,BigInt(0));

/**
 * Current epoch and next *height threshold*, without claiming an exact date.
 * At height 839,999: 1 block remains until block 840,000 starts the next epoch.
 */
export function issuanceAtHeight(height:number){
 const h=safeHeight(height),epoch=Math.floor(h/BLOCKS_PER_HALVING);
 const next=epoch<NONZERO_SUBSIDY_EPOCHS?(epoch+1)*BLOCKS_PER_HALVING:null;
 const issued=scheduledIssuanceSatsThroughHeight(h);
 return {
  height:h,
  epoch,
  subsidySats:subsidySats(h).toString(),
  nextHalvingHeight:next,
  blocksUntilNextHalving:next===null?null:next-h,
  issuedSatsIncludingGenesis:issued.toString(),
  maxScheduledIssuanceSatsIncludingGenesis:MAX_SCHEDULED_ISSUANCE_SATS.toString(),
  issuedPercentOfSchedule:Number(issued*BigInt(1_000_000)/MAX_SCHEDULED_ISSUANCE_SATS)/10_000,
  genesisCaveat:'Includes the unspendable genesis block subsidy; not circulating supply'
 };
}

export type FeeCost={
 transactionVbytes:number;
 selectedRateSatPerVbyte:number;
 estimatedTotalFeeSats:string;
 estimatedTotalFeeBtc:string;
};
export function feeCost(transactionVbytes:number,rateSatPerVbyte:number|string):FeeCost{
 if(!Number.isSafeInteger(transactionVbytes)||transactionVbytes<1||transactionVbytes>4_000_000)throw new RangeError('INVALID_VBYTES');
 const milliRate=rateInMilliSats(rateSatPerVbyte);
 const numerator=BigInt(transactionVbytes)*milliRate;
 // Required integer satoshis; rounding UP does not guarantee confirmation.
 const sats=(numerator+BigInt(999))/BigInt(1000);
 const btcWhole=sats/SATOSHIS_PER_BITCOIN,btcFraction=(sats%SATOSHIS_PER_BITCOIN).toString().padStart(8,'0');
 return {
  transactionVbytes,
  selectedRateSatPerVbyte:Number(milliRate)/1000,
  estimatedTotalFeeSats:sats.toString(),
  estimatedTotalFeeBtc:`${btcWhole}.${btcFraction}`
 };
}

export type FeeRecommendation={
 fastestFee:number;halfHourFee:number;hourFee:number;economyFee:number;minimumFee:number;
};
export type MempoolStats={count:number;vsize:number;totalFeeSats:string};
export type NetworkSummary={
 source:'mempool.space'|'self-hosted-esplora'|'bitcoin-core'|'other-documented-source';
 checkedAt:string;
 height:number;tipHash:string;fees:FeeRecommendation|null;
 backlog:MempoolStats|null;approxBlocksBacklog:number|null;
};

function nonnegativeInteger(x:unknown,max:number,label:string){
 if(typeof x!=='number'||!Number.isSafeInteger(x)||x<0||x>max)throw new RangeError('INVALID_'+label);
 return x;
}
function validFeeRate(x:unknown,key:string){
 if(typeof x!=='number'||!Number.isFinite(x)||x<=0||x>100_000)throw new RangeError('INVALID_'+key);
 return x;
}
/** Validate a documented mempool.space read response; no networking occurs here. */
export function normalizeMempoolRead(input:{
 height:string|number;tipHash:string;fees?:Record<string,unknown>|null;
 mempool?:Record<string,unknown>|null;checkedAt:string;
}):NetworkSummary{
 const height=typeof input.height==='string'&&/^\d+$/.test(input.height)?Number(input.height):input.height;
 if(typeof height!=='number')throw new RangeError('INVALID_HEIGHT');
 const h=safeHeight(height);
 if(!/^[a-f0-9]{64}$/i.test(input.tipHash))throw new RangeError('INVALID_TIP_HASH');
 const checked=Date.parse(input.checkedAt);
 if(!Number.isFinite(checked)||!input.checkedAt.endsWith('Z')||checked>Date.now()+60_000)throw new RangeError('INVALID_CHECKED_AT');
 const fields=['fastestFee','halfHourFee','hourFee','economyFee','minimumFee'] as const;
 const fees=input.fees?Object.fromEntries(fields.map(k=>[k,validFeeRate(input.fees![k],k)])) as FeeRecommendation:null;
 let backlog:MempoolStats|null=null;
 if(input.mempool){
  const count=nonnegativeInteger(input.mempool.count,10_000_000,'MEMPOOL_COUNT');
  const vsize=nonnegativeInteger(input.mempool.vsize,4_000_000_000,'MEMPOOL_VSIZE');
  const total=nonnegativeInteger(input.mempool.total_fee,21_000_000*100_000_000,'MEMPOOL_TOTAL_FEE');
  backlog={count,vsize,totalFeeSats:String(total)};
 }
 return {
  source:'mempool.space',checkedAt:input.checkedAt,height:h,tipHash:input.tipHash.toLowerCase(),
  fees,backlog,
  // Rough minimum block-capacity equivalent from vsize alone; NOT a confirmation-time estimate.
  approxBlocksBacklog:backlog?Math.ceil(backlog.vsize/1_000_000):null
 };
}

export type TipComparison='UNKNOWN'|'SAME_TIP'|'NEW_HEIGHT'|'OLDER_OR_LAGGING'|'SAME_HEIGHT_DIFFERENT_HASH';
/** Two observed tips can disagree without proving an actual chain reorganization. */
export function compareTips(previous:Pick<NetworkSummary,'height'|'tipHash'>|null,current:Pick<NetworkSummary,'height'|'tipHash'>):TipComparison{
 if(!previous)return 'UNKNOWN';
 if(current.height>previous.height)return 'NEW_HEIGHT';
 if(current.height<previous.height)return 'OLDER_OR_LAGGING';
 return current.tipHash===previous.tipHash?'SAME_TIP':'SAME_HEIGHT_DIFFERENT_HASH';
}
