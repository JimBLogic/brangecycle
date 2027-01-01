/** Strict decimal wire numbers. Missing/malformed text and nonzero underflow
 * are not valid observations, while a genuine observed zero remains valid.
 * Already-parsed JSON numbers cannot prove their original token spelling. */
export function finiteObservation(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? (value === 0 ? 0 : value) : null;
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) return null;
  const number = Number(text);
  if (!Number.isFinite(number) || (number === 0 && /[1-9]/.test(text.split(/[eE]/, 1)[0]))) return null;
  return number === 0 ? 0 : number;
}
