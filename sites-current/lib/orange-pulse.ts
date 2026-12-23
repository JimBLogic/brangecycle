/** Delegated ambient feedback. No preventDefault, layout writes to controls or React state. */
export function installOrangePulse(doc:Document,win:Window,root:HTMLElement){
 const motion=win.matchMedia('(prefers-reduced-motion: reduce)');let timer:number|undefined,pulse:HTMLElement|null=null;
 const clear=()=>{if(timer!==undefined){win.clearTimeout(timer);timer=undefined;}if(pulse){pulse.remove();pulse=null;}};
 const feedback=(raw:Event)=>{
  const event=raw as MouseEvent;
  if(event.button!==0)return;
  const candidate=event.target as Element|null;if(!candidate||typeof candidate.closest!=='function')return;
  let target=candidate.closest('a[href],button,summary,input:not([type="hidden"]):not([type="range"]),textarea,select,[role="button"],[role="tab"],[role="switch"],[data-orange-pulse]');
  if(!target||target.matches(':disabled,[aria-disabled="true"]')||target.closest('[inert],[aria-disabled="true"]'))return;
  if(target.matches('input[type="file"]'))target=target.closest('.file-label')??target;
  const rect=target.getBoundingClientRect();if(!rect.width||!rect.height)return;
  clear();const halo=doc.createElement('span');halo.className='orange-pulse';
  Object.assign(halo.style,{left:`${rect.left}px`,top:`${rect.top}px`,width:`${rect.width}px`,height:`${rect.height}px`,borderRadius:win.getComputedStyle(target).borderRadius});
  halo.dataset.reduced=String(motion.matches);
  if(motion.matches){halo.style.opacity='var(--orange-pulse-peak)';halo.style.animation='none';timer=win.setTimeout(clear,140);}
  else halo.addEventListener('animationend',()=>{if(pulse===halo){halo.remove();pulse=null;}},{once:true});
  pulse=halo;root.replaceChildren(halo);
 };
 doc.addEventListener('click',feedback,{passive:true});
 doc.addEventListener('scroll',clear,{capture:true,passive:true});doc.addEventListener('pointercancel',clear,{passive:true});doc.addEventListener('visibilitychange',clear);
 win.addEventListener('resize',clear,{passive:true});motion.addEventListener?.('change',clear);
 return()=>{doc.removeEventListener('click',feedback);doc.removeEventListener('scroll',clear,true);doc.removeEventListener('pointercancel',clear);doc.removeEventListener('visibilitychange',clear);win.removeEventListener('resize',clear);motion.removeEventListener?.('change',clear);clear();};
}
