import {finiteObservation, normalizeSeries} from "../../lib/series-quality.mjs";
import {sourcePolicy} from "./source-registry";
import {fetchUpstream} from "./upstream";

const START = "2015-01-01";
const SOURCE = "eia" as const;
const unavailable = (error:string) => ({points:[],error,source:SOURCE});

export async function readEiaWti(secret:string|undefined,request=fetchUpstream,now=Date.now()) {
  if (!secret) return unavailable("EIA key not configured");
  try {
    const url=new URL("https://api.eia.gov/v2/petroleum/pri/spt/data/");
    url.search=new URLSearchParams({
      api_key:secret,frequency:"daily","data[0]":"value","facets[series][]":"RWTC",
      start:START,end:new Date(now).toISOString().slice(0,10),
      "sort[0][column]":"period","sort[0][direction]":"desc",offset:"0",length:"5000",
    }).toString();
    const response=await request(url,{method:"GET",headers:{Accept:"application/json"}},sourcePolicy("eia-wti"));
    if (!response.ok) {
      await response.body?.cancel();
      return unavailable(`EIA HTTP ${response.status}`);
    }
    const payload=await response.json() as {response?:{data?:Array<{series?:string;period?:string;value?:unknown;units?:string}>}};
    if (!Array.isArray(payload?.response?.data)) return unavailable("EIA invalid observations");
    const points=normalizeSeries(payload.response.data.flatMap(row=>{
      if (row?.series!=="RWTC"||!["$/BBL","USD/BBL","DOLLARS PER BARREL"].includes(row.units?.trim().toUpperCase()??"")) return [];
      const date=row.period;
      if (typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<START) return [];
      const stamp=Date.parse(date);
      if (!Number.isFinite(stamp)||stamp>now||new Date(stamp).toISOString().slice(0,10)!==date) return [];
      const value=finiteObservation(row.value);
      return value==null?[]:[{date,value}];
    }));
    return points.length?{points,error:null,source:SOURCE}:unavailable("EIA no valid WTI observations");
  } catch {
    return unavailable("EIA transport or payload unavailable");
  }
}
