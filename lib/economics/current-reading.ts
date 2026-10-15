import type {Edition,ProviderCheck} from './types';
import {serveEdition,applyChecks} from './integrity';

/**
 * Canonical BrangeCycle read-time projection.
 *
 * The source edition is immutable. The view combines the edition's original
 * date, the most recent fully verified job and per-series provider checks.
 * Never fetch providers or write D1 from this read-only function.
 *
 * IMPORTANT: snapshot/edition history endpoints intentionally return the
 * unmodified historical edition, not this live readiness projection.
 */
export function currentReading(state:{
 edition:Edition|null;
 checks:ProviderCheck[];
 run:{last_verified_at:string|null}|null;
},now=Date.now()):Edition|null{
 return applyChecks(serveEdition(state.edition,now,state.run?.last_verified_at??null),state.checks);
}
