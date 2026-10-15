/**
 * BrangeCycle independent-runtime guard.
 *
 * ABCM is historical MIT-licensed source provenance, not a live service.
 * A checked-in local vendor directory remains valid; new network dependencies,
 * package dependencies, submodules, or imports from the external ABCM repository do not.
 *
 * Offline scanner: does not contact GitHub, ABCM, ChatGPT Sites, or data providers.
 */
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const APP_DIRS=['app','components','content','db','lib','vendor/abcm'];
const CODE_EXT=new Set(['.ts','.tsx','.mjs','.js','.mts','.cjs']);
const ARCHIVED_SOURCE='vendor/abcm';
const forbiddenHost='austrian-business-cycle-monitor.jimblogic.chatgpt.site';

function filesWithin(root,relative,files=[]){
 const at=path.join(root,relative);
 if(!fs.existsSync(at))return files;
 for(const dirent of fs.readdirSync(at,{withFileTypes:true})){
  const file=path.join(relative,dirent.name);
  if(dirent.isSymbolicLink())throw new Error('SYMLINK_IN_SOURCE:'+file);
  if(dirent.isDirectory())filesWithin(root,file,files);
  else if(dirent.isFile()&&CODE_EXT.has(path.extname(file)))files.push(file);
 }
 return files;
}

export function auditIndependence(root=process.cwd()){
 const failures=[];
 const packageFile=path.join(root,'package.json');
 if(!fs.existsSync(packageFile))return {ok:false,files:0,localVendorModules:0,failures:['MISSING_PACKAGE_JSON']};
 const pkg=JSON.parse(fs.readFileSync(packageFile,'utf8'));
 if(pkg.name!=='brangecycle')failures.push('PACKAGE_IS_NOT_BRANGECYCLE');
 for(const [name,version] of Object.entries({...pkg.dependencies,...pkg.devDependencies,...pkg.optionalDependencies})){
  if(/\babcm\b|austrianbusinesscyclemonitor|austrian-business-cycle-monitor/i.test(name+' '+version))failures.push('EXTERNAL_ABCM_PACKAGE:'+name);
 }
 if(fs.existsSync(path.join(root,'.gitmodules')))failures.push('UNREVIEWED_GIT_SUBMODULES');
 if(!fs.existsSync(path.join(root,ARCHIVED_SOURCE,'LICENSE')))failures.push('VENDOR_LICENSE_MISSING');
 const files=APP_DIRS.flatMap(dir=>filesWithin(root,dir));
 if(!files.length)failures.push('NO_RUNTIME_SOURCE_FILES');
 let localVendorModules=0;
 for(const file of files){
  const source=fs.readFileSync(path.join(root,file),'utf8');
  const ast=ts.createSourceFile(file,source,ts.ScriptTarget.Latest,true,file.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
  const modules=[];
  function visit(node){
   if((ts.isImportDeclaration(node)||ts.isExportDeclaration(node))&&node.moduleSpecifier&&ts.isStringLiteral(node.moduleSpecifier))modules.push(node.moduleSpecifier.text);
   if(ts.isCallExpression(node)&&node.arguments.length&&ts.isStringLiteral(node.arguments[0])&&
       (node.expression.kind===ts.SyntaxKind.ImportKeyword||(ts.isIdentifier(node.expression)&&node.expression.text==='require')))modules.push(node.arguments[0].text);
   if(ts.isStringLiteral(node)||ts.isNoSubstitutionTemplateLiteral(node)){
    const literal=node.text;
    if(literal.includes(forbiddenHost))failures.push('ABCM_NETWORK_HOST:'+file);
    if(/github\.com\/(?:JimBLogic|jimblogic)\/AustrianBusinessCycleMonitor/i.test(literal))failures.push('ABCM_GITHUB_RUNTIME_REF:'+file);
   }
   ts.forEachChild(node,visit);
  }
  visit(ast);
  for(const id of modules){
   if(/^(?:https?:|git\+|github:)/i.test(id))failures.push('REMOTE_RUNTIME_MODULE:'+file+':'+id);
   if(/AustrianBusinessCycleMonitor|austrian-business-cycle-monitor/i.test(id))failures.push('ABCM_REMOTE_MODULE:'+file+':'+id);
   if(id.includes('vendor/abcm'))localVendorModules++;
  }
 }
 const hostList=fs.readFileSync(path.join(root,'lib/economics/providers.ts'),'utf8');
 if(!hostList.includes('export function allowedUrl(')||!hostList.includes('const HOSTS=new Set('))failures.push('UPSTREAM_ALLOWLIST_MISSING');
 if(hostList.includes(forbiddenHost))failures.push('ABCM_HOST_ALLOWLISTED');
 // Tests must retain pinned parity fixtures; provenance does not require ABCM network calls.
 for(const required of ['vendor/abcm/model.ts','vendor/abcm/series-quality.mjs','vendor/abcm/source-policy.ts','tests/fixtures/canonical-segments.json']){
  if(!fs.existsSync(path.join(root,required)))failures.push('LOCAL_PARITY_SOURCE_MISSING:'+required);
 }
 return {ok:failures.length===0,files:files.length,localVendorModules,failures:[...new Set(failures)]};
}

if(process.argv[1]&&path.resolve(process.argv[1])===path.resolve(new URL(import.meta.url).pathname)){
 const report=auditIndependence();
 console.log(JSON.stringify(report,null,2));
 if(!report.ok)process.exitCode=1;
}
