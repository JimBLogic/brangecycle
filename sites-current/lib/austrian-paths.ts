import type {CaseProfile} from './scenario-editorial';

export const AUSTRIAN_PATHS={
 money:'austriaco-money',
 credit:'austriaco-creditRisk',
 real:'austriaco-production',
 prices:'austriaco-consumerPrices',
 fiscal:'austriaco-fiscalImpulse',
 mixed:'lecturas-austriacas',
 robustness:'austriaco-robustness'
} satisfies Record<CaseProfile,string>;
