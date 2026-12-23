import {collectIntake} from '../lib/economics/providers.ts';
import {makeEdition} from '../lib/economics/integrity.ts';
import {mkdir,writeFile} from 'node:fs/promises';
await mkdir('evidence',{recursive:true});
const intake=await collectIntake();const edition=await makeEdition(intake,null);
await writeFile('evidence/source-sample.json',JSON.stringify({intake,edition},null,2));
console.log(JSON.stringify({id:edition.id,status:edition.status,available:Object.values(edition.observations).filter(o=>o.value!==null).length,total:Object.keys(edition.observations).length,coverage:edition.inputsCoverage,checks:intake.checks.map(c=>({provider:c.providerId,success:c.success,error:c.errorCode})),quote:edition.observations.bitcoin.value!==null?'historical data available':'historical data unavailable'},null,2));
