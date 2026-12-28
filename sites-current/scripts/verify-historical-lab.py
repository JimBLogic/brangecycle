#!/usr/bin/env python3
import json, calendar, datetime as dt, decimal as dec, pathlib, hashlib, gzip, math, collections
D=dec.Decimal
dec.getcontext().prec=40
W={'money':14,'monetaryStance':13,'creditRisk':13,'termStructure':10,'production':12,'labour':8,'consumerPrices':9,'resourcesFx':6,'debtBurden':9,'fiscalImpulse':6}
MO={'m2','fedFunds','cpi','unemployment','industrialProduction','capacityUtilization','manufacturingSurvey','gold'}
QU={'federalDebt','debtToGdp','realGdpGrowth'}
ALLOWED=MO|QU|{'treasury10y','treasury2y','yieldCurve','oil','dollar'}
ROOT=pathlib.Path(__file__).resolve().parents[1]
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(b):return json.loads(b,parse_int=D,parse_float=D)
def m_end(x):return x.replace(day=calendar.monthrange(x.year,x.month)[1])
def p_end(k,x):
 if k in MO:return m_end(x)
 if k in QU:return m_end(x.replace(month=(x.month-1)//3*3+3,day=1))
 return x
def rows(v):return [(dt.date.fromisoformat(x['date']),x['value']) for x in v]
def strict_points(v):
 assert all(type(p['value']) is D and p['value'].is_finite() for p in v)
 assert all(a['date']<b['date'] for a,b in zip(v,v[1:]))
 assert all(dt.date.fromisoformat(p['date']).isoformat()==p['date'] for p in v)
def read_inputs(report):
 raw=gzip.decompress((ROOT/'evidence/history-lab/public-edition-20261228.json.gz').read_bytes())
 n=load(raw); mraw=(ROOT/'lib/archive-manifest.json').read_bytes(); m=load(mraw); integ=report['integrity']
 assert sha(raw)==integ['nativeFixtureSha256'] and n['sourceResponseSha256']==integ['nativeResponseSha256']
 assert n['editionVariant']==report['modelVersion']=='brange-public-beta-4'
 assert n['editionAt']==report['nativeEditionAt']=='2026-12-28T04:02:40.411Z'
 assert sha(mraw)==integ['archiveManifestSha256'] and m['edition']==report['archiveEditionAt']=='2026-12-04T07:58:52.946Z'
 assert n['recordedPublicScore']==51 and n['recordedPublicCoverage']==D('.87')
 assert set(n['series'])==ALLOWED and sum(map(len,n['series'].values()))==16241
 assert len(m['series'])==9
 old={}
 for k,e in m['series'].items():
  assert k in ALLOWED and '/' not in e['file'] and '\\' not in e['file']
  b=(ROOT/'public/history'/e['file']).read_bytes(); h=sha(b)
  assert h==integ['archiveFilesSha256'][k] and e['file'].endswith('-'+h[:16]+'.json')
  v=load(b);strict_points(v)
  assert len(v)==e['count'] and v[0]['date']==e['first'] and v[-1]['date']==e['last']
  assert v[-1]['date']<'2015-01-01'<=n['series'][k][0]['date']
  old[k]=v
 assert set(integ['archiveFilesSha256'])==set(old) and sum(map(len,old.values()))==43913
 merged={}
 for k,v in n['series'].items():
  strict_points(v); merged[k]=rows(old.get(k,[])+v)
  assert all(a[0]<b[0] for a,b in zip(merged[k],merged[k][1:]))
  actual=report['seriesCoverage'][k]
  assert (actual['nativeCount'],actual['archiveCount'],actual['combinedCount'])==(len(v),len(old.get(k,[])),len(merged[k]))
 assert sum(map(len,merged.values()))==60154
 return merged
def fresh(merged,k,cut):
 upto=[p for p in merged.get(k,[]) if p_end(k,p[0])<=cut]
 if not upto:return []
 latest=upto[-1][0]; limit=75 if k in MO else 160 if k in QU else 14
 anchor=latest if k in {'manufacturingSurvey','gold'} else p_end(k,latest)
 # End-of-day UTC: age at exactly the nominal limit plus a partial day is stale.
 return upto if 0<=(cut-anchor).days<limit else []
def baseline(p,days):
 if not p:return None
 d=p[-1][0]
 if days==365:
  matching=[x for x in p if (x[0].year,x[0].month)==(d.year-1,d.month)]
  exact=[x for x in matching if x[0].day==d.day]
  return exact[0] if exact else matching[0] if len(matching)==1 else None
 eligible=[x for x in p if x[0]<=d-dt.timedelta(days=days)]
 return eligible[-1] if eligible else None
def move(p,days=365,pct=True):
 a=baseline(p,days)
 if a is None:return None
 if pct:return (p[-1][1]/a[1]-1)*100 if a[1] else None
 return p[-1][1]-a[1]
def latest(p):return p[-1][1] if p else None
def real_rate(r,c,cut):
 rd={(x.year,x.month):y for x,y in r};cd={(x.year,x.month):y for x,y in c}
 common=[k for k in rd if k in cd and (k[0]-1,k[1]) in cd]
 if not common:return None
 y,m=max(common);a=cd[y-1,m]
 if a==0 or (cut-m_end(dt.date(y,m,1))).days>=75:return None
 return rd[y,m]-(cd[y,m]/a-1)*100
def clamp(v):
 lower=math.floor(v)
 return max(0,min(100,lower+(v-lower>=.5)))
def ev(fn,*v):return None if any(x is None for x in v) else clamp(fn(*v))
def score(merged,cut,decimal=False):
 cast=D if decimal else float
 r={k:[(d,cast(v)) for d,v in fresh(merged,k,cut)] for k in ALLOWED}
 s={
 'money':ev(lambda x:50+x*6,move(r['m2'])),
 'monetaryStance':ev(lambda x,y:45-x*8-y*3,move(r['fedFunds'],pct=False),real_rate(r['fedFunds'],r['cpi'],cut)),
 'creditRisk':None,
 'termStructure':ev(lambda x:35+max(0,-x)*35,latest(r['yieldCurve'])),
 'production':ev(lambda x,y:45-x*6-y*5,move(r['industrialProduction']),move(r['capacityUtilization'],pct=False)),
 'labour':ev(lambda x:35+x*25,move(r['unemployment'],pct=False)),
 'consumerPrices':ev(lambda x:25+x*12,move(r['cpi'])),
 'resourcesFx':ev(lambda x,y:40+x*cast('.55')-y*cast('.65'),move(r['oil'],90),move(r['dollar'],90)),
 'debtBurden':ev(lambda x:35+max(0,x-80)*cast('.75'),latest(r['debtToGdp'])),
 'fiscalImpulse':ev(lambda x:35+x*3,move(r['federalDebt'])),
 }
 w=sum(W[k] for k,v in s.items() if v is not None);num=sum(W[k]*v for k,v in s.items() if v is not None)
 return ((2*num+w)//(2*w) if w>=70 else None,w,s)
def main():
 raw=(ROOT/'lib/historical-lab-report.json').read_bytes(); report=json.loads(raw,parse_float=D)
 merged=read_inputs(report)
 assert report['mode']=='retrospective-revised-data' and report['pointInTime'] is False and report['publicationDatesKnown'] is False and report['minimumCoverage']==D('.7')
 assert set(report['seriesCoverage'])==ALLOWED|{'treasuryDebt'} and report['seriesCoverage']['treasuryDebt']['combinedCount']==0
 assert sum(v['archiveCount'] for v in report['seriesCoverage'].values())==43913 and sum(v['nativeCount'] for v in report['seriesCoverage'].values())==16241
 assert len(report['rows'])==323 and report['rows'][0]['date']=='2000-01-31' and report['rows'][-1]['date']=='2026-11-30'
 scored=[];decimal_differences=collections.Counter();last=None
 for row in report['rows']:
  cut=dt.date.fromisoformat(row['date']);assert cut==m_end(cut)
  if last:assert cut==m_end(last+dt.timedelta(days=1))
  last=cut;v,w,s=score(merged,cut);dv,dw,ds=score(merged,cut,decimal=True)
  assert (row['score'],row['coverage'],row['signalScores'])==(v,D(w)/100,s),row['date']
  assert (v,w)==(dv,dw),row['date']
  for k in s:
   if s[k]!=ds[k]:decimal_differences[k]+=1;assert k=='labour' and abs(s[k]-ds[k])==1
  assert set(row['missingSignals'])=={k for k,x in s.items() if x is None}
  assert (row['score'] is None)==(row['regime'] is None)
  assert set(row['lastObservationDates'])==set(row['lastObservationValues'])==set(report['seriesCoverage'])
  for k,d in row['lastObservationDates'].items():
   upto=[x for x in merged.get(k,[]) if p_end(k,x[0])<=cut];p=upto[-1] if upto else (None,None)
   assert (d,row['lastObservationValues'][k])==(p[0].isoformat() if p[0] else None,p[1]),(row['date'],k)
  if row['score'] is not None:scored.append(row['date'])
 assert report['firstScoredDate']==scored[0]=='2016-01-31' and report['lastScoredDate']==scored[-1]=='2026-11-30'
 assert len(scored)==131 and decimal_differences=={'labour':56}
 print(json.dumps({'status':'PASS_INDEPENDENT_HISTORICAL_LAB','report_sha256':sha(raw),'checkedMonths':len(report['rows']),'scoredMonths':len(scored),'signalChecks':len(report['rows'])*10,'evidenceDateValueChecks':len(report['rows'])*17,'decimalExactCompositeDifferences':0,'decimalSignalHalfTieDifferences':dict(decimal_differences)},indent=2))
if __name__=='__main__':main()
