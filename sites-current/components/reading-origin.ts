// Capture before showModal changes focus. When the reading mode rebuilds the
// section, restore its local counterpart instead of the first term on the page.
export function readingOrigin(button:HTMLButtonElement){
 const top=button.getBoundingClientRect().top;
 const {scrollX,scrollY}=window;
 const topic=button.dataset.topic;
 const sections:string[]=[];
 for(let node=button.parentElement;node&&node.id!=='main';node=node.parentElement){
  if(node.id)sections.push(node.id);
 }
 return ()=>{
  const visible=(node:HTMLElement)=>node.getClientRects().length>0;
  let target:HTMLElement|undefined=visible(button)?button:undefined;
  if(!target){
   for(const id of sections){
    const section=document.getElementById(id);
    if(!section||!visible(section))continue;
    const match=topic&&Array.from(section.querySelectorAll<HTMLButtonElement>('button[data-topic]'))
     .find(el=>el.dataset.topic===topic&&visible(el));
    target=match||section.querySelector<HTMLElement>('h2,h3,summary')||section;
    break;
   }
  }
  if(!target){
   window.scrollTo({left:scrollX,top:scrollY,behavior:'instant'});
   const main=document.getElementById('main');
   const nearby=Array.from(main?.querySelectorAll<HTMLElement>('h2,h3,button[data-topic]')??[])
    .filter(visible).sort((a,b)=>Math.abs(a.getBoundingClientRect().top-top)-Math.abs(b.getBoundingClientRect().top-top));
   target=nearby[0]??main??undefined;
   if(!target)return;
  }
  if(!target.hasAttribute('tabindex')&&target.tabIndex<0){
   target.tabIndex=-1;
   target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});
  }
  target.focus({preventScroll:true});
  const rect=target.getBoundingClientRect();
  const offset=Math.min(top,Math.max(0,window.innerHeight-rect.height));
  window.scrollTo({left:scrollX,top:window.scrollY+rect.top-offset,behavior:'instant'});
 };
}

// The scrollbar is part of the dialog, even if it is the event target.
export function outsideDialog(event:React.MouseEvent<HTMLDialogElement>){
 if(event.target!==event.currentTarget)return;
 const {left,right,top,bottom}=event.currentTarget.getBoundingClientRect();
 if(event.clientX<left||event.clientX>=right||event.clientY<top||event.clientY>=bottom)event.currentTarget.close();
}

export function sheetGesture(dx:number,dy:number){
 if(Math.hypot(dx,dy)<8)return 'tap';
 return dy>=60&&dy>Math.abs(dx)*1.5?'dismiss':'cancel';
}
