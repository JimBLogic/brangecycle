export const PUBLIC_MODEL = 'brange-public-beta-4';
export const PUBLIC_SERIES_KEYS: readonly string[] = Object.freeze([
  'm2','fedFunds','treasury10y','treasury2y','yieldCurve','cpi','unemployment',
  'federalDebt','debtToGdp','oil','gold','dollar','industrialProduction',
  'capacityUtilization','realGdpGrowth','manufacturingSurvey','treasuryDebt',
]);
const APPROVED = new Set(PUBLIC_SERIES_KEYS);
export const publicSeries = (key: string) => APPROVED.has(key);
