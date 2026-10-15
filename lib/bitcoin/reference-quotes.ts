/**
 * Standalone BrangeCycle BTC reference quote parsing.
 * No fetch, account creation, secrets, storage, scheduled work or runtime coupling.
 * Commercial redistribution/archival rights MUST be reviewed before enabling.
 */
export type BtcReferenceQuote={
 source:'coingecko-demo';
 kind:'AGGREGATED_INDICATIVE_REFERENCE';
 usd:number;eur:number;
 observedAt:string;collectedAt:string;ageSeconds:number;
 freshness:'RECENT'|'OLD'|'STALE';
 marketCapUsd:number|null;volume24hUsd:number|null;change24hPercent:number|null;
 attribution:'Powered by CoinGecko';
};
export const COINGECKO_SOURCE_POLICY={
 name:'CoinGecko Demo API',identifier:'coingecko-demo',
 queryUrl:'https://api.coingecko.com/api/v3/simple/price',
 plan:'DEMO',
 trialCostUsdPerMonth:0,
 monthlyTrialCreditCeiling:10_000,
 minRefreshSeconds:600,
 publicDisplayApproval:'NOT_GRANTED_BY_THIS_CODE',
 sponsorSupportedCommercialApproval:'REQUIRES_RIGHTS_REVIEW',
 longTermD1RetentionApproval:'REQUIRES_RIGHTS_REVIEW',
 rawApiRedistributionApproval:'REQUIRES_RIGHTS_REVIEW',
 attribution:'Powered by CoinGecko',
 termsUrl:'https://www.coingecko.com/en/api_terms',
 pricingUrl:'https://www.coingecko.com/en/api/pricing'
} as const;

function numberField(value:unknown,min:number,max:number,label:string,optional=false):number|null{
 if(value===undefined||value===null){if(optional)return null;throw new RangeError('MISSING_'+label);}
 if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)throw new RangeError('INVALID_'+label);
 return value;
}
function objectRecord(value:unknown):Record<string,unknown>{
 if(!value||Array.isArray(value)||typeof value!=='object')throw new TypeError('INVALID_GECKO_DOCUMENT');
 return value as Record<string,unknown>;
}

/** Validate the documented CoinGecko /simple/price shape; does not request it. */
export function parseCoinGeckoBitcoinReference(input:unknown,collectedAt:string):BtcReferenceQuote{
 const at=Date.parse(collectedAt);
 if(!Number.isFinite(at)||!collectedAt.endsWith('Z'))throw new RangeError('INVALID_COLLECTION_TIME');
 const btc=objectRecord(objectRecord(input).bitcoin);
 const usd=numberField(btc.usd,0.00000001,1_000_000_000,'BTC_USD')!;
 const eur=numberField(btc.eur,0.00000001,1_000_000_000,'BTC_EUR')!;
 const stamp=numberField(btc.last_updated_at,1,5_000_000_000,'OBSERVATION_TIME')!;
 if(!Number.isSafeInteger(stamp))throw new RangeError('INVALID_OBSERVATION_TIME');
 const observedMs=stamp*1000;
 if(observedMs>at+60_000)throw new RangeError('FUTURE_OBSERVATION');
 if(observedMs<at-365*864e5)throw new RangeError('IMPLAUSIBLE_OBSERVATION_AGE');
 const seconds=Math.max(0,Math.floor((at-observedMs)/1000));
 return {
  source:'coingecko-demo',
  kind:'AGGREGATED_INDICATIVE_REFERENCE',
  usd,eur,
  observedAt:new Date(observedMs).toISOString(),
  collectedAt:new Date(at).toISOString(),
  ageSeconds:seconds,
  freshness:seconds<=180?'RECENT':seconds<=600?'OLD':'STALE',
  marketCapUsd:numberField(btc.usd_market_cap,0,1e18,'MARKET_CAP',true),
  volume24hUsd:numberField(btc.usd_24h_vol,0,1e18,'24H_VOLUME',true),
  change24hPercent:numberField(btc.usd_24h_change,-100,1e7,'24H_CHANGE',true),
  attribution:'Powered by CoinGecko'
 };
}

/** Planning estimate only. Not proof of an actual quota/rate limiter. */
export function monthlyCallsAtFixedInterval(intervalSeconds:number,days=30):number{
 if(!Number.isSafeInteger(intervalSeconds)||intervalSeconds<1||intervalSeconds>86400||!Number.isSafeInteger(days)||days<1||days>31)throw new RangeError('INVALID_INTERVAL');
 return Math.ceil(days*86400/intervalSeconds);
}
/** Explicitly fail closed if a caller attempts to treat Demo as licensed commercial data. */
export function assertCoinGeckoSponsorRights(approval:{
 writtenPermission:boolean;publicDisplay:boolean;archiving:boolean;rawRedistribution:boolean
},usage:'DISPLAY'|'ARCHIVE'|'REDISTRIBUTE'){
 if(!approval.writtenPermission)throw new Error('COINGECKO_COMMERCIAL_RIGHTS_UNVERIFIED');
 if(usage==='DISPLAY'&&!approval.publicDisplay)throw new Error('COINGECKO_DISPLAY_NOT_APPROVED');
 if(usage==='ARCHIVE'&&!approval.archiving)throw new Error('COINGECKO_ARCHIVAL_NOT_APPROVED');
 if(usage==='REDISTRIBUTE'&&!approval.rawRedistribution)throw new Error('COINGECKO_REDISTRIBUTION_NOT_APPROVED');
 return true;
}
