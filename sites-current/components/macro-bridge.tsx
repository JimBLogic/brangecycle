import {GuideShelf} from './concept-guide';
import {BY_KEY} from '../lib/economics/registry';
import type {Edition,Locale} from '../lib/economics/types';
import {dateText,link,say} from '../lib/routes';
import {LAB_SERIES,monthlyMeans,type LabKey,type MonthlyPoint} from '../lib/research-pairs';
import {IndexReading} from './index-reading';
import {MacroBridgeChart} from './macro-bridge-chart';
import {DepthPanel} from './reading-mode';
import {ResearchPairLab} from './research-pair-lab';

const ORIGINAL='https://austrian-business-cycle-monitor.jimblogic.chatgpt.site/';
export function MacroBridge({locale:l,edition:e,historical,mode}:{locale:Locale;edition:Edition|null;historical:Edition|null;mode:'shared'|'archive'|'empty'}){
 const series:Partial<Record<LabKey,MonthlyPoint[]>>={};
 if(e)for(const k of LAB_SERIES)series[k]=monthlyMeans(e.series[k]??[],e.checkedAt.slice(0,10),BY_KEY[k].frequency==='daily'?'daily':'monthly');
 const chartSeries=e?['m2','creditSpread','industrialProduction','bitcoin'].filter(k=>(e.series[k]?.length??0)>=2).map(key=>({key,points:e.series[key],observation:e.observations[key]})):[];
 const archive=mode==='archive'?(historical??(e?.status!=='WITHHELD'?e:null)):null;
 const displayed=mode==='archive'&&e?{...e,status:'WITHHELD' as const}:e;
 const status=mode==='shared'?say(l,'Edición compartida por ABCM','Edition supplied by ABCM'):mode==='archive'?say(l,'Archivo histórico · no es una edición actual','Historical archive · not a current edition'):say(l,'Sin edición disponible en BrangeCycle','No edition available in BrangeCycle');
 return <div className="macro-bridge">
  <header className="bridge-hero" id="top"><div><span className="eyebrow">{say(l,'BRANGECYCLE · DATOS MACRO','BRANGECYCLE · MACRO DATA')}</span>
   <h1>{say(l,'Monitor macro','Macro monitor')}</h1><p>{say(l,'Sigue el dinero, el crédito y la actividad sin confundir una lectura histórica con el ciclo de hoy.','Follow money, credit and activity without mistaking a historical reading for today’s cycle.')}</p>
   <div className="scope-links"><a className="button primary" href={ORIGINAL}>{say(l,'Abrir el monitor original (ABCM)','Open the original monitor (ABCM)')}</a><a className="button secondary" href="#simulador-indice">{say(l,'Ir al simulador','Go to the simulator')}</a></div></div>
   <aside className="bridge-source" aria-label={say(l,'Estado de los datos','Data status')}><strong>{status}</strong>{e&&<time dateTime={e.committedAt}>{dateText(l,e.committedAt,true)} · Madrid</time>}
   <p>{say(l,'BrangeCycle aún no tiene su propia edición macro verificada. Abrir la página no activa la recogida de datos.','BrangeCycle does not yet have its own verified macro edition. Visiting this page does not trigger collection.')}</p>
   <a href={link(l,'status')}>{say(l,'Ver estado de las fuentes','See source status')}</a></aside>
  </header>
  <nav className="bridge-nav" aria-label={say(l,'Secciones del monitor','Monitor sections')}><a href="#lectura-indice">{say(l,'Índice','Score')}</a>{chartSeries.length>0&&<a href="#dashboard">{say(l,'Gráfico','Chart')}</a>}{e&&<a href="#correlaciones">{say(l,'Correlaciones','Correlations')}</a>}<a href={link(l,'method')}>{say(l,'Método','Method')}</a><a href={link(l,'legal')}>{say(l,'Alcance y límites','Scope and limits')}</a></nav>
  <GuideShelf locale={l}/>
  <IndexReading locale={l} edition={displayed} historical={archive} expandSimulator/>
  {chartSeries.length>0&&e&&<MacroBridgeChart locale={l} chartSeries={chartSeries} snapshotId={e.id} historic={mode==='archive'}/>}
  <div id="correlaciones">{e?<DepthPanel title={say(l,'Calcular correlaciones con esta edición','Calculate correlations with this edition')} summary={say(l,'Compara cambios mensuales; no se rellenan huecos.','Compare monthly changes without filling gaps.')}><ResearchPairLab locale={l} series={series}/></DepthPanel>:<p className="bridge-muted">{say(l,'Los gráficos y las correlaciones necesitan datos verificados. Puedes explorarlos en el monitor original.','Charts and correlations require verified data. Explore them in the original monitor.')}</p>}</div>
 </div>;
}
