import type {Point} from './types';

// Match the reference month even when providers label different days.
// Quarterly observations already carry their quarter-start month.
// For daily Treasury closes allow a prior trading day around the anniversary.
export function annualBase(points:readonly Point[], daily=false):Point|null {
  const end=points.at(-1);
  if(!end)return null;
  const [year,month,day]=end.date.split('-').map(Number);
  if (!daily) {
    const targetMonth = (year - 1) + end.date.slice(4, 7);
    // Older editions can contain two vintages with different day conventions.
    const candidates = points.filter(point => point.date.slice(0, 7) === targetMonth);
    const exact = candidates.find(point => point.date.slice(8) === end.date.slice(8));
    return exact ?? (candidates.length === 1 ? candidates[0] : null);
  }
  const lastDay=new Date(Date.UTC(year-1,month,0)).getUTCDate();
  const target=Date.UTC(year-1,month-1,Math.min(day,lastDay));
  for(let i=points.length-2;i>=0;i--){
    const age=target-Date.parse(points[i].date);
    if(age>=0)return age<=7*86400000?points[i]:null;
  }
  return null;
}
