type ArtName='summit'|'radar'|'bitcoin-world';
/** Decorative artwork is kept separate from all measured economic charts. */
export function BrandArt({name,className='',priority=false}:{name:ArtName;className?:string;priority?:boolean}){
 const ratio=name==='radar'?{width:960,height:640}:{width:960,height:480};
 return <picture className={`brand-art ${className}`}>
  <source type="image/avif" srcSet={`/images/${name}-480.avif 480w, /images/${name}-960.avif 960w, /images/${name}-1440.avif 1440w`} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 640px"/>
  <img src={`/images/${name}-960.jpg`} srcSet={`/images/${name}-480.jpg 480w, /images/${name}-960.jpg 960w, /images/${name}-1440.jpg 1440w`} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 640px" width={ratio.width} height={ratio.height} alt="" loading={priority?'eager':'lazy'} fetchPriority={priority?'high':'low'} decoding="async"/>
 </picture>;
}
