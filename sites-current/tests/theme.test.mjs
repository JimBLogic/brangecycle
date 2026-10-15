import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {THEME_BOOTSTRAP,THEME_KEY,getThemeSnapshot,setTheme,subscribeTheme} from '../lib/theme.ts';

function harness({saved=null,light=true,blocked=false}={}){
 const media=new EventTarget();media.matches=light;const window=new EventTarget();window.matchMedia=()=>media;
 const document={documentElement:{dataset:{}}};
 const localStorage={getItem:()=>{if(blocked)throw new Error('Storage blocked');return saved;},setItem:(key,value)=>{if(blocked)throw new Error('Storage blocked');assert.equal(key,THEME_KEY);saved=value;}};
 vm.runInNewContext(THEME_BOOTSTRAP,{window,document,localStorage});
 return {window,document,localStorage,media,readSaved:()=>saved};
}
test('first paint follows a light or dark browser when there is no saved choice',()=>{
 for(const light of [true,false]){const h=harness({light});assert.equal(h.document.documentElement.dataset.theme,light?'light':'dark');assert.equal(h.document.documentElement.dataset.themePreference,'system');}
});
test('a saved theme takes priority over the opposite browser preference',()=>{
 for(const saved of ['light','dark']){const h=harness({saved,light:saved!=='light'});assert.equal(h.document.documentElement.dataset.theme,saved);assert.equal(h.document.documentElement.dataset.themePreference,'explicit');}
});
test('invalid saved values fall back to browser preference',()=>{
 for(const saved of ['auto','broken','',null]){const h=harness({saved});assert.equal(h.document.documentElement.dataset.theme,'light');assert.equal(h.document.documentElement.dataset.themePreference,'system');}
});
test('blocked storage does not prevent the initial light theme',()=>{
 const h=harness({blocked:true});assert.equal(h.document.documentElement.dataset.theme,'light');
});

function withGlobals(h,run){const names=['window','document','localStorage'];const before=new Map(names.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));try{for(const k of names)Object.defineProperty(globalThis,k,{configurable:true,value:h[k]});run();}finally{for(const k of names){const descriptor=before.get(k);if(descriptor)Object.defineProperty(globalThis,k,descriptor);else delete globalThis[k];}}}
test('system changes update the control, while a manual choice remains stable',()=>{
 const h=harness();withGlobals(h,()=>{let changes=0;const stop=subscribeTheme(()=>changes++);assert.equal(getThemeSnapshot(),'light');h.media.matches=false;h.media.dispatchEvent(new Event('change'));assert.equal(getThemeSnapshot(),'dark');assert.equal(changes,1);setTheme('light');assert.equal(h.readSaved(),'light');assert.equal(changes,2);h.media.dispatchEvent(new Event('change'));assert.equal(getThemeSnapshot(),'light');assert.equal(changes,2);stop();setTheme('dark');assert.equal(changes,2);});
});
test('manual toggling remains usable when storage is blocked',()=>{
 const h=harness({blocked:true});withGlobals(h,()=>{let changes=0;const stop=subscribeTheme(()=>changes++);setTheme('dark');assert.equal(getThemeSnapshot(),'dark');assert.equal(h.document.documentElement.dataset.themePreference,'explicit');assert.equal(changes,1);h.media.dispatchEvent(new Event('change'));assert.equal(getThemeSnapshot(),'dark');stop();});
});
test('another tab can change or clear the explicit preference',()=>{
 const h=harness();withGlobals(h,()=>{let changes=0;const stop=subscribeTheme(()=>changes++);function storage(key,newValue){const e=new Event('storage');Object.assign(e,{key,newValue});h.window.dispatchEvent(e);}storage('unrelated','dark');assert.equal(changes,0);storage(THEME_KEY,'dark');assert.equal(getThemeSnapshot(),'dark');assert.equal(changes,1);storage(null,null);assert.equal(getThemeSnapshot(),'light');assert.equal(h.document.documentElement.dataset.themePreference,'system');assert.equal(changes,2);stop();});
});
