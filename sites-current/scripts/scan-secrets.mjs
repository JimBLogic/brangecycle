import {execFileSync} from 'node:child_process';import fs from 'node:fs';import path from 'node:path';
const tracked=execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard']).toString().split('\0').filter(Boolean);
function walk(dir){return fs.existsSync(dir)?fs.readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?walk(path.join(dir,x.name)):[path.join(dir,x.name)]):[];}
const files=[...new Set([...tracked,...walk('dist')])].filter(f=>/\.(?:ts|tsx|js|mjs|json|md|yaml|yml|txt|html|css)$/.test(f));
const patterns=[/sk-(?:proj-|org-)?[A-Za-z0-9_-]{24,}/g,/ghp_[A-Za-z0-9]{30,}/g,/github_pat_[A-Za-z0-9_]{30,}/g,/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g,/Bearer\s+[A-Za-z0-9_.-]{40,}/g];
const findings=[];
for(const file of files){const body=fs.readFileSync(file,'utf8');patterns.forEach((p,i)=>{p.lastIndex=0;if(p.test(body))findings.push({file,pattern:i});});}
const report={timestamp:new Date().toISOString(),scope:'Tracked and new source text plus built artifact, pattern scan only; no matched values printed',files:files.length,status:findings.length?'FAIL':'PASS',findings};fs.writeFileSync('evidence/secret-scan-v5.json',JSON.stringify(report,null,2));console.log(JSON.stringify({status:report.status,files:report.files,findings:findings.length}));process.exit(findings.length?1:0);
