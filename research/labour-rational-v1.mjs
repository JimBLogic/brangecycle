/** Research-only candidate. Never import into production or historical projection. */
export const LEGACY_VERSION='brange-public-beta-4';
export const CANDIDATE_VERSION='brange-research-labour-rational-v1';
export const WEIGHT_UNITS=Object.freeze({money:14,monetaryStance:13,creditRisk:13,termStructure:10,production:12,labour:8,consumerPrices:9,resourcesFx:6,debtBurden:9,fiscalImpulse:6});
const SIGNALS=Object.keys(WEIGHT_UNITS), MIN_WEIGHT=70, SCALE=10n**18n;
function decimalPercent(text){
 // Provenance/precision must be independently verified by the caller.
 if(typeof text!=='string'||text.length>22||! /^(?:0|[1-9][0-9]{0,2})(?:\.[0-9]{1,18})?$/.test(text))throw new TypeError('INVALID_DECIMAL_PERCENT');
 const [whole,fraction='']=text.split('.');const x=BigInt(whole)*SCALE+BigInt(fraction.padEnd(18,'0'));
 if(x>100n*SCALE)throw new RangeError('PERCENT_OUT_OF_RANGE');return x;
}
export function exactLabourScore(current,prior){
 const x=35n*SCALE+25n*(decimalPercent(current)-decimalPercent(prior));
 if(x<=0n)return 0;if(x>=100n*SCALE)return 100;return Number((2n*x+SCALE)/(2n*SCALE));
}
export function legacyLabourScore(current,prior){
 decimalPercent(current);decimalPercent(prior);return Math.max(0,Math.min(100,Math.round(35+25*(Number(current)-Number(prior)))));
}
export function aggregate(signals){
 if(!signals||Object.keys(signals).length!==SIGNALS.length||!SIGNALS.every(k=>Object.hasOwn(signals,k)))throw new TypeError('SIGNAL_MASK_MISMATCH');
 let numerator=0,units=0;for(const k of SIGNALS){const score=signals[k];if(score===null)continue;if(!Number.isInteger(score)||score<0||score>100)throw new RangeError('INVALID_SIGNAL_SCORE:'+k);numerator+=WEIGHT_UNITS[k]*score;units+=WEIGHT_UNITS[k];}
 return {numerator,units,score:units>=MIN_WEIGHT?Math.floor((2*numerator+units)/(2*units)):null};
}
export function compareLabour(signals,decimalInputs){
 const old=aggregate(signals);
 if(signals.labour===null){if(decimalInputs!==null)throw new Error('MASK_CHANGE_FORBIDDEN');return {baselineModel:LEGACY_VERSION,candidateModel:CANDIDATE_VERSION,legacyLabour:null,candidateLabour:null,legacyComposite:old.score,candidateComposite:old.score,units:old.units,delta:null,status:'LABOUR_NOT_AVAILABLE'};}
 if(!decimalInputs||typeof decimalInputs!=='object')throw new Error('MISSING_VALIDATED_DECIMAL_PAIR');const {current,prior}=decimalInputs;
 // Input observation dates and source edition are an independent precondition.
 const legacy=legacyLabourScore(current,prior);if(legacy!==signals.labour)throw new Error('BASELINE_LABOUR_MISMATCH');
 const corrected=exactLabourScore(current,prior),next=aggregate({...signals,labour:corrected});if(next.units!==old.units)throw new Error('MASK_CHANGE_FORBIDDEN');
 return {baselineModel:LEGACY_VERSION,candidateModel:CANDIDATE_VERSION,legacyLabour:legacy,candidateLabour:corrected,legacyComposite:old.score,candidateComposite:next.score,units:old.units,delta:corrected-legacy,status:'RESEARCH_ONLY'};
}
