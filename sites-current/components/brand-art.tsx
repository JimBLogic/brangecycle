'use client';
import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {artPolicy,type ArtName,type ArtPlacement} from '../lib/art-policy';
export type {ArtName} from '../lib/art-policy';
// Computed CSS selects one theme before paint, including a persisted light choice.
// Inactive custom-property URLs are not applied to background-image.
export function BrandArt({name,className='',priority=false,placement}:{name:ArtName;className?:string;priority?:boolean;placement?:ArtPlacement}){
 const container=useRef<HTMLDivElement>(null),{ratio,widths,sizes,kind,compact}=artPolicy(name,placement),eager=priority&&!compact;
 const [ready,setReady]=useState(eager);
 useEffect(()=>{if(eager)return;const node=container.current;if(!node)return;
  if(typeof IntersectionObserver==='undefined'){const timer=setTimeout(()=>setReady(true),0);return()=>clearTimeout(timer);}
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setReady(true);observer.disconnect();}},{rootMargin:'160px'});observer.observe(node);return()=>observer.disconnect();
 },[eager]);
 const sources:Record<string,string>={};
 for(const theme of ['dark','light'])for(const [slot,index] of [['small',0],['large',1]] as const){
  const a=widths[index],b=widths[Math.min(index+1,widths.length-1)],base='/images/'+name+'-'+theme+'-v2-';
  sources['--art-'+theme+'-'+slot]='image-set(url("'+base+a+'.avif") 1x type("image/avif"), url("'+base+b+'.avif") 2x type("image/avif"), url("'+base+a+'.jpg") 1x type("image/jpeg"), url("'+base+b+'.jpg") 2x type("image/jpeg"))';
 }
 const style={...sources,aspectRatio:ratio.width+'/'+ratio.height} as CSSProperties;
 return <div ref={container} className={'brand-art theme-art-direct '+className+(ready?' art-activated':'')} data-art={name} data-placement={kind} aria-hidden="true" style={style}>
  <span className="brand-paint"/>
  <noscript><picture><source type="image/avif" srcSet={widths.map(w=>'/images/'+name+'-dark-v2-'+w+'.avif '+w+'w').join(', ')} sizes={sizes}/><img src={'/images/'+name+'-dark-v2-'+widths[1]+'.jpg'} srcSet={widths.map(w=>'/images/'+name+'-dark-v2-'+w+'.jpg '+w+'w').join(', ')} sizes={sizes} width={ratio.width} height={ratio.height} alt="" loading={eager?'eager':'lazy'} decoding="async"/></picture></noscript>
 </div>;
}
