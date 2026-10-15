'use client';
import {useState,useRef,useEffect} from 'react';
import {artPolicy,type ArtName,type ArtPlacement} from '../lib/art-policy';
export type {ArtName} from '../lib/art-policy';
/** Both theme layers keep stable URLs and dimensions; CSS follows the pre-paint theme. */
export function BrandArt({name,className='',priority=false,placement}:{name:ArtName;className?:string;priority?:boolean;placement?:ArtPlacement}){
 const container=useRef<HTMLDivElement>(null);
 const [ready,setReady]=useState({dark:false,light:false});
 useEffect(()=>{let alive=true;for(const img of container.current?.querySelectorAll('img')??[]){if(!img.complete||!img.naturalWidth)continue;const theme=img.closest('picture')?.classList.contains('art-layer-light')?'light':'dark';void img.decode().catch(()=>undefined).then(()=>{if(alive&&img.naturalWidth)setReady(current=>({...current,[theme]:true}));});}return()=>{alive=false;};},[name]);
 const {ratio,widths,sizes,kind,compact}=artPolicy(name,placement);
 const eager=priority&&!compact;
 return <div ref={container} className={`brand-art ${className}${ready.dark?' art-dark-ready':''}${ready.light?' art-light-ready':''}`} data-art={name} data-placement={kind}>
  {(['dark','light'] as const).map(theme=>{
   const asset=`${name}-${theme}-v2`;
   return <picture key={theme} className={`art-layer art-layer-${theme}`}>
    <source type="image/avif" srcSet={widths.map(w=>`/images/${asset}-${w}.avif ${w}w`).join(', ')} sizes={sizes}/>
    <img src={`/images/${asset}-${widths[1]}.jpg`} srcSet={widths.map(w=>`/images/${asset}-${w}.jpg ${w}w`).join(', ')} sizes={sizes} width={ratio.width} height={ratio.height} alt="" loading={eager?'eager':'lazy'} fetchPriority={eager?'auto':'low'} decoding="async" onLoad={async event=>{
     const img=event.currentTarget;
     try{await img.decode();}catch{if(!img.complete||img.naturalWidth===0)return;}
     setReady(current=>current[theme]?current:{...current,[theme]:true});
    }}/>
   </picture>;
  })}
 </div>;
}
