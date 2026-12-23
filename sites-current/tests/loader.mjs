import {registerHooks} from 'node:module';
import {existsSync,readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';
registerHooks({
 resolve(specifier,context,next){
 if(specifier==='cloudflare:workers')return {url:'data:text/javascript,export const env = globalThis.__brangeTestEnv ?? %7B%7D;',shortCircuit:true};
 if(specifier.startsWith('@/')){const base=new URL('../'+specifier.slice(2),import.meta.url);for(const ext of ['', '.ts','.tsx','.mjs','.js']){const path=new URL(base.href+ext);if(existsSync(path))return next(path.href,context);} }
 if(specifier.startsWith('.')&&context.parentURL){const base=new URL(specifier,context.parentURL);if(!/\.[a-z]+$/.test(base.pathname))for(const ext of ['.ts','.tsx','.mjs','.js']){const path=new URL(base.href+ext);if(existsSync(path))return next(path.href,context);} }return next(specifier,context);},
 load(url,context,next){if(url.endsWith('.json'))return {format:'module',source:'export default '+JSON.stringify(JSON.parse(readFileSync(fileURLToPath(url),'utf8'))),shortCircuit:true};if(url.endsWith('.ts')||url.endsWith('.tsx')){const source=readFileSync(fileURLToPath(url),'utf8');return {format:'module',source:ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText,shortCircuit:true};}return next(url,context);}
});
