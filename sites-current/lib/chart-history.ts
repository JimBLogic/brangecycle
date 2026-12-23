import manifest from './archive-manifest.json';
import type {Point,SeriesDefinition} from './economics/types';
import {publicSeries} from './public-series';

export const archiveEdition = manifest.edition;

export function archiveFor(definition:SeriesDefinition) {
  const {key,id,unit,frequency} = definition;
  if (!publicSeries(key) || !definition.download || !Object.hasOwn(manifest.series,key)) return null;
  const entry = manifest.series[key as keyof typeof manifest.series];
  return entry.id===id && entry.unit===unit && entry.frequency===frequency ? entry : null;
}

export async function fetchHistory(definition:SeriesDefinition,signal:AbortSignal):Promise<Point[]> {
  const entry = archiveFor(definition);
  if (!entry) return [];
  const response = await fetch('/history/'+entry.file,{signal});
  if (!response.ok) throw Error('Archive unavailable');
  const bytes = await response.arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  const prefix = Array.from(hash.slice(0,8),n=>n.toString(16).padStart(2,'0')).join('');
  if (!entry.file.endsWith('-'+prefix+'.json')) throw Error('Archive checksum mismatch');
  const points = JSON.parse(new TextDecoder().decode(bytes));
  if (!Array.isArray(points) || points.length!==entry.count ||
      points[0]?.date!==entry.first || points.at(-1)?.date!==entry.last) throw Error('Invalid archive');
  return points;
}

// Only prepend whole periods. The live edition owns its entire observation range.
export function prependHistory(history:Point[],native:Point[],frequency:string) {
  if (!native.length || !history.length) return native;
  const width = frequency==='daily' ? 10 : 7;
  const first = native[0].date.slice(0,width);
  return history.filter(p=>p.date.slice(0,width)<first).concat(native);
}
