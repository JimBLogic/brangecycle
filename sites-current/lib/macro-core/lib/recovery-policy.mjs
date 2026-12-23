export function isRecoveryWindow(now=Date.now(), commissioningAt) {
  const at=typeof commissioningAt==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(commissioningAt)?Date.parse(commissioningAt):NaN;
  // One short owner-configured window following a runtime provider change.
  if(Number.isFinite(at)&&now>=at&&now<at+15*60_000)return true;
  return new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Madrid",hourCycle:"h23",hour:"2-digit"}).format(now)==="06";
}
export function normalizedCoverage(weight) {
  return typeof weight==="number"&&Number.isFinite(weight)&&weight>=0&&weight<=1.000000001?weight:0;
}
export function hasUsableIndex(provenance, score) {
  return ['complete','provisional'].includes(provenance?.modelStatus) &&
    normalizedCoverage(provenance?.availableWeight) >= .7 &&
    typeof score === 'number' && Number.isFinite(score) && score >= 0 && score <= 100;
}
export function improvesRecovery(previousWeight,previousCount,nextWeight,nextCount,previousIndex=false,nextIndex=false) {
  const prior=normalizedCoverage(previousWeight),next=normalizedCoverage(nextWeight);
  return next >= prior-1e-8 && nextCount>=previousCount && (!previousIndex||nextIndex) &&
    (next>prior+1e-8||nextCount>previousCount||(!previousIndex&&nextIndex));
}
