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
def require(condition,reason):
 if not condition:raise ValueError(reason)
# Arithmetic evidence is type-checked; this is not a full metadata schema validator.
def unique_object(items):
 result={}
 for key,value in items:
  require(key not in result,f'Duplicate JSON key: {key}')
  result[key]=value
 return result
def reject_constant(value):raise ValueError(f'Invalid JSON numeric constant: {value}')
def load(b):return json.loads(b,parse_int=int,parse_float=D,parse_constant=reject_constant,object_pairs_hook=unique_object)
def finite_number(value):return type(value) is int or (type(value) is D and value.is_finite())
def count(value):return type(value) is int and value>=0
def nullable_score(value):return value is None or (type(value) is int and 0<=value<=100)
def nullable_number(value):return value is None or finite_number(value)
def m_end(x):return x.replace(day=calendar.monthrange(x.year,x.month)[1])
def p_end(k,x):
 if k in MO:return m_end(x)
 if k in QU:return m_end(x.replace(month=(x.month-1)//3*3+3,day=1))
 return x
def rows(v):return [(dt.date.fromisoformat(x['date']),x['value']) for x in v]
def strict_points(v):
 require(all(finite_number(p['value']) for p in v),'Non-finite or non-numeric observation')
 require(all(a['date']<b['date'] for a,b in zip(v,v[1:])),'Unordered or duplicate observation dates')
 require(all(dt.date.fromisoformat(p['date']).isoformat()==p['date'] for p in v),'Non-canonical observation date')
def read_inputs(report):
 raw=gzip.decompress((ROOT/'evidence/history-lab/public-edition-20261228.json.gz').read_bytes())
 n=load(raw); mraw=(ROOT/'lib/archive-manifest.json').read_bytes(); m=load(mraw); integ=report['integrity']
 require(sha(raw)==integ['nativeFixtureSha256'] and n['sourceResponseSha256']==integ['nativeResponseSha256'],'Native fixture digest mismatch')
 require(n['editionVariant']==report['modelVersion']=='brange-public-beta-4','Unexpected model version')
 require(n['editionAt']==report['nativeEditionAt']=='2026-12-28T04:02:40.411Z','Native edition mismatch')
 require(sha(mraw)==integ['archiveManifestSha256'] and m['edition']==report['archiveEditionAt']=='2026-12-04T07:58:52.946Z','Archive manifest digest or edition mismatch')
 require(nullable_score(n['recordedPublicScore']) and finite_number(n['recordedPublicCoverage']) and n['recordedPublicScore']==51 and n['recordedPublicCoverage']==D('.87'),'Native score or coverage mismatch')
 require(set(n['series'])==ALLOWED and sum(map(len,n['series'].values()))==16241,'Native series or count mismatch')
 require(len(m['series'])==9,'Archive series count mismatch')
 old={}
 for k,e in m['series'].items():
  require(k in ALLOWED and '/' not in e['file'] and '\\' not in e['file'],'Disallowed archive key or path')
  b=(ROOT/'public/history'/e['file']).read_bytes(); h=sha(b)
  require(h==integ['archiveFilesSha256'][k] and e['file'].endswith('-'+h[:16]+'.json'),f'Archive file digest mismatch: {k}')
  v=load(b);strict_points(v)
  require(count(e['count']) and len(v)==e['count'] and v[0]['date']==e['first'] and v[-1]['date']==e['last'],f'Archive boundaries mismatch: {k}')
  require(v[-1]['date']<'2015-01-01'<=n['series'][k][0]['date'],f'Archive and native intervals overlap: {k}')
  old[k]=v
 require(set(integ['archiveFilesSha256'])==set(old) and sum(map(len,old.values()))==43913,'Archive digest keys or total count mismatch')
 merged={}
 for k,v in n['series'].items():
  strict_points(v); merged[k]=rows(old.get(k,[])+v)
  require(all(a[0]<b[0] for a,b in zip(merged[k],merged[k][1:])),f'Merged dates unordered: {k}')
  actual=report['seriesCoverage'][k]
  require(all(count(actual[field]) for field in ('nativeCount','archiveCount','combinedCount')),f'Invalid series coverage count type: {k}')
  require((actual['nativeCount'],actual['archiveCount'],actual['combinedCount'])==(len(v),len(old.get(k,[])),len(merged[k])),f'Series coverage count mismatch: {k}')
 require(sum(map(len,merged.values()))==60154,'Combined observation count mismatch')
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
 raw=(ROOT/'lib/historical-lab-report.json').read_bytes(); report=load(raw)
 merged=read_inputs(report)
 require(report['mode']=='retrospective-revised-data' and report['pointInTime'] is False and report['publicationDatesKnown'] is False and finite_number(report['minimumCoverage']) and report['minimumCoverage']==D('.7'),'Historical report mode or minimum coverage mismatch')
 require(set(report['seriesCoverage'])==ALLOWED|{'treasuryDebt'} and report['seriesCoverage']['treasuryDebt']['combinedCount']==0,'Historical report series allowlist mismatch')
 require(all(count(v[field]) for v in report['seriesCoverage'].values() for field in ('nativeCount','archiveCount','combinedCount')),'Invalid historical report source count type')
 require(sum(v['archiveCount'] for v in report['seriesCoverage'].values())==43913 and sum(v['nativeCount'] for v in report['seriesCoverage'].values())==16241,'Historical report source counts mismatch')
 require(len(report['rows'])==323 and report['rows'][0]['date']=='2000-01-31' and report['rows'][-1]['date']=='2026-11-30','Historical report row count or endpoints mismatch')
 scored=[];decimal_differences=collections.Counter();last=None
 for row in report['rows']:
  cut=dt.date.fromisoformat(row['date'])
  require(cut==m_end(cut) and cut.isoformat()==row['date'],f'Non-canonical monthly cutoff: {row["date"]}')
  if last:require(cut==m_end(last+dt.timedelta(days=1)),f'Missing or duplicate month: {cut}')
  require(nullable_score(row['score']) and all(nullable_score(x) for x in row['signalScores'].values()),f'Invalid score type or range: {cut}')
  require(finite_number(row['coverage']) and 0<=row['coverage']<=1,f'Invalid coverage type or range: {cut}')
  require(all(nullable_number(x) for x in row['lastObservationValues'].values()),f'Invalid observation value type: {cut}')
  last=cut;v,w,s=score(merged,cut);dv,dw,ds=score(merged,cut,decimal=True)
  require((row['score'],row['coverage'],row['signalScores'])==(v,D(w)/100,s),f'Score, coverage or signal mismatch: {cut}')
  require((v,w)==(dv,dw),f'Decimal composite mismatch: {cut}')
  for k in s:
   if s[k]!=ds[k]:
    decimal_differences[k]+=1
    require(k=='labour' and abs(s[k]-ds[k])==1,f'Unexpected Decimal rounding difference: {cut}, {k}')
  require(set(row['missingSignals'])=={k for k,x in s.items() if x is None},f'Missing signal list mismatch: {cut}')
  require((row['score'] is None)==(row['regime'] is None),f'Score/regime nullability mismatch: {cut}')
  require(set(row['lastObservationDates'])==set(row['lastObservationValues'])==set(report['seriesCoverage']),f'Observation evidence keys mismatch: {cut}')
  for k,d in row['lastObservationDates'].items():
   upto=[x for x in merged.get(k,[]) if p_end(k,x[0])<=cut];p=upto[-1] if upto else (None,None)
   require((d,row['lastObservationValues'][k])==(p[0].isoformat() if p[0] else None,p[1]),f'Observation evidence mismatch: {cut}, {k}')
  if row['score'] is not None:scored.append(row['date'])
 require(len(scored)==131 and report['firstScoredDate']==scored[0]=='2016-01-31' and report['lastScoredDate']==scored[-1]=='2026-11-30','Scored month count or endpoints mismatch')
 require(decimal_differences=={'labour':56},'Unexpected Decimal rounding difference count')
 print(json.dumps({'status':'PASS_INDEPENDENT_HISTORICAL_LAB','report_sha256':sha(raw),'checkedMonths':len(report['rows']),'scoredMonths':len(scored),'signalChecks':len(report['rows'])*10,'evidenceDateValueChecks':len(report['rows'])*17,'decimalExactCompositeDifferences':0,'decimalSignalHalfTieDifferences':dict(decimal_differences)},indent=2))
if __name__=='__main__':main()
