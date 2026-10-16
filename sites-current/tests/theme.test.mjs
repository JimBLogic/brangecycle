import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {THEME_BOOTSTRAP,THEME_KEY,getThemeSnapshot,setTheme,subscribeTheme,resetThemePreference} from '../lib/theme.ts';

function harness({saved=null,light=true,blocked=false}={}){
 const media=new EventTarget();media.matches=light;const window=new EventTarget();window.matchMedia=()=>media;
 const document={documentElement:{dataset:{}}};
 const localStorage={getItem:()=>{if(blocked)throw new Error('Storage blocked');return saved;},removeItem:key=>{if(blocked)throw new Error('Storage blocked');assert.equal(key,THEME_KEY);saved=null;},setItem:(key,value)=>{if(blocked)throw new Error('Storage blocked');assert.equal(key,THEME_KEY);saved=value;}};
 vm.runInNewContext(THEME_BOOTSTRAP,{window,document,localStorage});
 return {window,document,localStorage,media,readSaved:()=>saved};
}
test('first paint is dark regardless of browser preference without a saved choice',()=>{
 for(const light of [true,false]){const h=harness({light});assert.equal(h.document.documentElement.dataset.theme,'dark');assert.equal(h.document.documentElement.dataset.themePreference,'default');}
});
test('a saved theme takes priority over the opposite browser preference',()=>{
 for(const saved of ['light','dark']){const h=harness({saved,light:saved!=='light'});assert.equal(h.document.documentElement.dataset.theme,saved);assert.equal(h.document.documentElement.dataset.themePreference,'explicit');}
});
test('invalid saved values fall back to dark',()=>{
 for(const saved of ['auto','broken','',null]){const h=harness({saved});assert.equal(h.document.documentElement.dataset.theme,'dark');assert.equal(h.document.documentElement.dataset.themePreference,'default');}
});
test('blocked storage does not prevent the initial dark theme',()=>{
 const h=harness({blocked:true});assert.equal(h.document.documentElement.dataset.theme,'dark');
});

function withGlobals(h,run){const names=['window','document','localStorage'];const before=new Map(names.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));try{for(const k of names)Object.defineProperty(globalThis,k,{configurable:true,value:h[k]});run();}finally{for(const k of names){const descriptor=before.get(k);if(descriptor)Object.defineProperty(globalThis,k,descriptor);else delete globalThis[k];}}}
test('system changes leave dark default and explicit choices unchanged',()=>{const h=harness();withGlobals(h,()=>{let changes=0;const stop=subscribeTheme(()=>changes++);assert.equal(getThemeSnapshot(),'dark');h.media.matches=false;h.media.dispatchEvent(new Event('change'));assert.equal(getThemeSnapshot(),'dark');assert.equal(changes,0);setTheme('light');assert.equal(h.readSaved(),'light');assert.equal(changes,1);h.media.dispatchEvent(new Event('change'));assert.equal(getThemeSnapshot(),'light');assert.equal(changes,1);stop();setTheme('dark');assert.equal(changes,1);});});
test('manual toggling remains usable when storage is blocked',()=>{
 const h=harness({blocked:true});withGlobals(h,()=>{let changes=0;const stop=subscribeTheme(()=>changes++);setTheme('dark');assert.equal(getThemeSnapshot(),'dark');assert.equal(h.document.documentElement.dataset.themePreference,'explicit');assert.equal(changes,1);h.media.dispatchEvent(new Event('change'));assert.equal(getThemeSnapshot(),'dark');stop();});
});
test('another tab can change or clear the explicit preference',()=>{
 const h=harness();withGlobals(h,()=>{let changes=0;const stop=subscribeTheme(()=>changes++);function storage(key,newValue){const e=new Event('storage');Object.assign(e,{key,newValue});h.window.dispatchEvent(e);}storage('unrelated','dark');assert.equal(changes,0);storage(THEME_KEY,'dark');assert.equal(getThemeSnapshot(),'dark');assert.equal(changes,1);storage(null,null);assert.equal(getThemeSnapshot(),'dark');assert.equal(h.document.documentElement.dataset.themePreference,'default');assert.equal(changes,2);stop();});
});

test('privacy reset clears only appearance, restores dark default and notifies subscribers',()=>{const h=harness({saved:'light'});withGlobals(h,()=>{let changes=0;const stop=subscribeTheme(()=>changes++);assert.equal(resetThemePreference(),true);assert.equal(h.readSaved(),null);assert.equal(getThemeSnapshot(),'dark');assert.equal(h.document.documentElement.dataset.themePreference,'default');assert.equal(changes,1);stop();});});
test('appearance reset remains usable when storage is blocked',()=>{const h=harness({saved:'light',blocked:true});withGlobals(h,()=>{assert.equal(resetThemePreference(),false);assert.equal(getThemeSnapshot(),'dark');});});
