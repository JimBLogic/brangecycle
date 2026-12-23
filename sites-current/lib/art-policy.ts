export type ArtName='scene-horizon'|'scene-cycle'|'scene-explorer'|'scene-bitcoin'|'scene-radar'|'scene-changes'|'scene-method'|'scene-sources'|'scene-health'|'scene-academy'|'citadel-tower'|'citadel-classic'|'exchange'|'changes-icon'|'radar-icon'|'method-icon'|'archive-icon'|'export-icon'|'alerts-icon'|'citadel'|'summit'|'radar'|'bitcoin-world'|'academy-icon'|'signals-icon'|'verified-icon';
export type ArtPlacement='hero'|'panorama'|'section'|'emblem'|'card'|'mini';
export function artPolicy(name:ArtName,placement?:ArtPlacement){
 const kind=placement??(name==='citadel-classic'?'mini':name.endsWith('-icon')?'emblem':'section');
 const compact=['emblem','card','mini'].includes(kind),square=name.endsWith('-icon');
 return {kind,compact,widths:compact?[160,320,640]:[480,960,1440],ratio:square?{width:640,height:640}:name==='radar'?{width:960,height:640}:{width:960,height:480},sizes:kind==='panorama'?'(max-width: 480px) calc(100vw - 32px), (max-width: 768px) calc(100vw - 40px), (max-width: 1360px) calc(100vw - 80px), 1280px':kind==='mini'?'(max-width: 600px) 88px, 144px':kind==='card'?'64px':kind==='emblem'?'(max-width: 600px) 64px, 96px':kind==='hero'?'(max-width: 600px) calc(100vw - 32px), (max-width: 900px) calc(100vw - 40px), (max-width: 1280px) 44vw, 560px':'(max-width: 600px) calc(100vw - 32px), (max-width: 900px) 400px, 460px'};
}
