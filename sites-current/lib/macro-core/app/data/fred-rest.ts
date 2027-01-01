import {finiteObservation, normalizeSeries} from "../../lib/series-quality.mjs";
import {fetchUpstream} from "./upstream";
import {sourcePolicy} from "./source-registry";

export function fredObservationUrl(series: string, key: string, query: Record<string,string>) {
  const url = new URL("https://api.stlouisfed.org/fred/series/observations");
  url.search = new URLSearchParams({series_id: series, api_key: key, file_type: "json", ...query}).toString();
  return url;
}

export const fredRequestInit = {method: "GET", headers: {Accept: "application/json"}} satisfies RequestInit;

/** The keyed provider request never uses CDN cache overrides or returns raw errors. */
export async function readFredHistory(series: string, key: string, request = fetchUpstream, now = Date.now()) {
  const empty = (error: string) => ({points: [], error});
  try {
    const url = fredObservationUrl(series, key, {observation_start: "2015-01-01"});
    const response = await request(url, fredRequestInit, sourcePolicy("fred-rest"));
    if (!response.ok) {
      await response.body?.cancel();
      return empty(`FRED REST HTTP ${response.status}`);
    }
    const payload = await response.json() as {observations?: Array<{date?: unknown; value?: unknown}>};
    if (!Array.isArray(payload?.observations)) return empty("FRED REST invalid observations");
    const points = normalizeSeries(payload.observations.flatMap(item => {
      const date = item?.date;
      if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < "2015-01-01") return [];
      const stamp = Date.parse(date);
      if (!Number.isFinite(stamp) || stamp > now || new Date(stamp).toISOString().slice(0, 10) !== date) return [];
      const value = finiteObservation(item.value);
      return value == null ? [] : [{date,value}];
    }), now);
    return points.length ? {points,error:null} : empty("FRED REST no valid observations");
  } catch {
    return empty("FRED REST transport or payload unavailable");
  }
}
