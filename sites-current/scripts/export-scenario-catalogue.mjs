import {writeFileSync} from 'node:fs';
import {CASE_PROFILES,buildCase} from '../lib/scenario-editorial.ts';
import {pointReading} from '../lib/score-reading.ts';
const f=n=>Number(n.toFixed(5)).toString();
const cell=v=>'"'+String(v??'').replaceAll('"','""')+'"';
const rows=[['id','puntos','enfoque','focus','posicion','position','comprobacion','check','prueba concreta','concrete check','límite inferior sin redondear','límite superior sin redondear','superior incluido','ilustracion matematica','arithmetic illustration']];
for(let score=0;score<=100;score++)for(const p of CASE_PROFILES){
 const a=buildCase(score,p,'es'),b=buildCase(score,p,'en');
 const illustration=(c,l)=>c.illustration?
  `${c.basis}: ${f(c.illustration.group)} × ${f(c.illustration.weight)} + ${f(c.illustration.other)} × ${f(1-c.illustration.weight)} ≈ ${score} (${l==='es'?'medias hipotéticas con cobertura completa':'hypothetical means at full coverage'})`:
  `${f(c.rawExample)} → ${f(c.perturbed)} · ${l==='es'?'entero publicado':'displayed integer'}: ${c.beforeRound} → ${c.afterRound} (${l==='es'?'sensibilidad aritmética; +1 punto de la señal IPC, con cobertura completa':'arithmetic sensitivity; +1 CPI signal point at full coverage'})`;
 rows.push([a.id,score,a.title,b.title,pointReading(score,'es'),pointReading(score,'en'),a.question,b.question,a.action,b.action,a.lower,a.upper,a.upperIncluded,illustration(a,'es'),illustration(b,'en')]);
}
if(!process.argv[2])throw new Error('Provide the output path');
writeFileSync(process.argv[2],'\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n');
console.log(rows.length-1,'bilingual cases');
