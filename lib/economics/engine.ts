/**
 * BrangeCycle's own model interface.
 *
 * Calculation baseline is a frozen MIT-licensed local copy, never an ABCM API,
 * database, Git dependency, or runtime import from another repository.
 * See vendor/abcm/LICENSE and docs/REUSE_MAP.md for historical provenance.
 *
 * When BrangeCycle changes formulas, introduce a separately versioned model
 * here with new golden fixtures; do not silently mutate the pinned reference.
 */
import {referenceModel} from '../../vendor/abcm/model';
export const calculateBrangeCycleModel:typeof referenceModel=referenceModel;
