import {link,say} from '../lib/routes';
import type {Locale} from '../lib/economics/types';
import {GuideShelf,Term} from './concept-guide';
export {Term} from './concept-guide';

export function ReadingCompass({locale:l,macro=false}:{locale:Locale;macro?:boolean}){
 return <>{macro&&<GuideShelf locale={l} macro/>}<section className="section reading-compass" aria-labelledby="reading-compass-title">
  <h2 id="reading-compass-title">{say(l,'Lee el ciclo en tres pasos','Read the cycle in three steps')}</h2>
  <div className="reading-starts">
   <article><h3>{say(l,'1. Mira qué pasó','1. See what happened')}</h3><p>{say(l,'Empieza por la fecha del dato y qué cambió. Si falta una cifra, no la leas como cero.','Start with the date of the observation and what changed. A missing number is not zero.')}</p><a href={macro?'#pulso':link(l,'briefs')+'#changes'}>{say(l,'Ver observaciones','See observations')}</a></article>
   <article><h3>{say(l,'2. Entiende la puntuación','2. Understand the score')}</h3><p>{say(l,'Es un resumen de señales de dinero, crédito, actividad y otros factores. No anticipa el precio de Bitcoin.','It combines signals about money, credit, activity and other factors. It does not predict Bitcoin’s price.')}</p><Term locale={l} topic="score" macro={macro}/></article>
   <article><h3>{say(l,'3. Compara explicaciones','3. Compare explanations')}</h3><p>{say(l,'Separa el dato, el cálculo y la lectura de BrangeCycle. Luego contrasta con lo que cada autor escribió.','Separate the observation, the calculation and BrangeCycle’s interpretation. Then compare it with what each author wrote.')}</p><a href={link(l,'learn')+'#biblioteca'}>{say(l,'Explorar autores y fuentes','Explore authors and sources')}</a></article>
  </div>
 </section></>;
}
