export type Point = { date: string; value: number };
export type Locale = 'es' | 'en';
export type Frequency = 'daily' | 'monthly' | 'quarterly' | 'intraday';
export interface SeriesDefinition {
 key:string; slug:string; id:string; producer:string; sourceUrl:string;
 name:Record<Locale,string>; description:Record<Locale,string>; group:string;
 unit:string; frequency:Frequency; maxAgeDays:number; materialThreshold:number;
 thresholdKind:'absolute'|'percent'; min:number; max:number; download:boolean;
}
export interface Observation {
 seriesId:string; providerId:string; providerSeriesId:string; sourceUrl:string; licenseNote:string;
 value:number|null; unit:string; frequency:Frequency; periodStart:string; periodEnd:string;
 observationDate:string; releasedAt:string|null; checkedAt:string; lastSuccessfulCheckAt:string|null;
 fetchedAt:string|null; validatedAt:string|null; vintageId:string; revisionOf:string|null;
 validationStatus:'VALID'|'MISSING'; freshnessStatus:'CURRENT'|'OLD'|'STALE'|'UNAVAILABLE';
 fallbackRole:'PRIMARY'|'EQUIVALENT_BACKUP'|'LAST_KNOWN_GOOD'; errorCode:string|null;
}
export interface ProviderCheck {id:string; providerId:string;seriesKeys:string[];checkedAt:string;success:boolean;errorCode:string|null;attempts:number;latencyMs:number;bodyHash:string|null;status:number|null;selectedProvider?:string;}
export type EventKind='NEW_OBSERVATION'|'OFFICIAL_REVISION'|'MATERIAL_MOVE'|'MODEL_REGIME_CHANGE'|'MODEL_POLICY_CHANGE'|'SOURCE_FAILOVER'|'SOURCE_RECOVERED'|'DIVERGENCE'|'NO_MATERIAL_CHANGE';
export interface ChangeEvent {id:string;kind:EventKind;seriesId:string|null;date:string;before:number|string|null;after:number|string|null;snapshotId:string;previousSnapshotId:string|null;importance:number;sourceUrl:string|null;}
export interface ModelResult {
 modelStatus:string;modelInputsAvailable:number;modelInputsTotal:number;modelReady:boolean;availableWeight:number;
 engineReady:Record<string,boolean>;signalReady:Record<string,boolean>;regime:string;
 scores:Record<string,number|null>;signals:{key:string;value:number|null}[];
 correlations:Record<string,number|null>;correlationEvidence:Record<string,{observations:number;startMonth:string|null;endMonth:string|null}>;
 ratios:Record<string,number|null>;ratioEvidence:Record<string,{status:string;observationMonth:string|null;numerator:number|null;denominator:number|null;numeratorObservations:number;denominatorObservations:number}>;
 sixForce:{modelVersion:string;status:string;available:number;total:number;synthesis:string;activePatterns:string[];divergences:string[];forces:Record<string,{state:string;value:number|null;change:number|null;observedAt:string|null;sourceKey:string;available:boolean}>};
}
export type CalculationWindowReason='available'|'missing-current'|'input-ineligible'|'missing-comparator'|'zero-base'|'stale-aligned-month'|'no-common-month'|'unavailable';
export type CalculationWindow={kind:'latest'|'annual-reference-month'|'annual-anniversary'|'prior-at-or-before-90d'|'aligned-month';nominalTarget:string|null;actualDays:number|null;lagDays:number|null;referenceMonths:number|null;reason:CalculationWindowReason;operandMonths?:{fedFunds:string;cpiCurrent:string;cpiBase:string}};
export type CalculationWindowStatus='verified'|'policy-withheld'|'edition-withheld'|'component-withheld'|'unverified';
export type CalculationWindows=Record<string,{status:CalculationWindowStatus;inputs:{series:string;unit:string;start:string|null;end:string|null;window:CalculationWindow}[];reasons?:CalculationWindowReason[]}>;
export interface Edition {
 id:string;schemaVersion:string;modelVersion:string;sourcePolicyVersion:string;checkedAt:string;committedAt:string;
 effectiveAsOf:string;contentHash:string;inputsCoverage:{available:number;total:number;usableWeight:number};
 status:'COMPLETE'|'PROVISIONAL'|'WITHHELD';observations:Record<string,Observation>;series:Record<string,Point[]>;
 calculationAsOf?:string;calculationWindows?:CalculationWindows;
 model:ModelResult;sourceChecks:string[];events:ChangeEvent[];previousSnapshotId:string|null;
}
export interface Quote {price:number|null;observedAt:string|null;provider:string;consensus:string;spreadPercent:number|null;sources:string[];observations:{source:string;price:number;observedAt:string;timestampMeaning?:string}[];checkedAt:string;}
export interface Intake {series:Record<string,Point[]>;providers:Record<string,string>;checks:ProviderCheck[];quote:Quote;checkedAt:string;}
