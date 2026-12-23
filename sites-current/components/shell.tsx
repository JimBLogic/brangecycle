import {ConceptProvider} from './concept-guide';
import {LABELS,link,say} from '../lib/routes';
import type {Locale} from '../lib/economics/types';
import {ReadingModeControl,ReadingModeProvider} from './reading-mode';
import {ShellControls} from './shell-controls';
import {ResearchNavigation} from './research-navigation';
import {LocaleLink} from './locale-link';
import {BrandWordmark} from './brand-mark';
export function Shell({locale,active,tail='',children}:{locale:Locale;active:string;tail?:string;children:React.ReactNode}){return <ReadingModeProvider>
 <a className="skip" href="#main">{say(locale,'Saltar al contenido','Skip to content')}</a>
 <header className="masthead"><ResearchNavigation locale={locale} active={active} mobile/><div className="nav-inner"><a className="brand" href={link(locale,'home')} aria-label="BrangeCycle"><BrandWordmark/></a><ResearchNavigation locale={locale} active={active}/><div className="utilities"><a className="radar-link" aria-label={LABELS.radar[locale]} title={LABELS.radar[locale]} href={link(locale,'radar')}>◎ <span>{LABELS.radar[locale]}</span></a><LocaleLink locale={locale} active={active} tail={tail}/><ReadingModeControl locale={locale}/><ShellControls locale={locale}/></div></div></header>
 <main id="main" className="container" tabIndex={-1}><ConceptProvider>{children}</ConceptProvider></main>
 <footer className="trust-footer"><div className="container footer-inner"><div><a className="brand" href={link(locale,'home')} aria-label="BrangeCycle"><BrandWordmark/></a><p>{say(locale,'Comprende el ciclo. Cuestiona el relato.','Understand the cycle. Question the narrative.')}</p><small>{say(locale,'Investigación de JimBLogic · beta pública','Research by JimBLogic · public beta')}</small></div><nav aria-label={say(locale,'Confianza y transparencia','Trust and transparency')}>{['method','sources','status','privacy','legal','about','changelog'].map(k=><a href={link(locale,k)} key={k}>{LABELS[k][locale]}</a>)}<a href={`/rss/${locale}`}>RSS</a><a href="https://github.com/JimBLogic" target="_blank" rel="noopener noreferrer">JimBLogic ↗</a></nav><p className="disclaimer">{say(locale,'Análisis educativo. El índice mide presión modelada, no probabilidad de recesión ni rentabilidad esperada. Datos con sus fechas originales.','Educational analysis. The score measures modelled pressure, not recession probability or expected returns. Data retain their original dates.')}</p></div></footer>
 </ReadingModeProvider>}
