/** Original decorative SVGs. Tokens supply both theme variants without duplicate downloads. */
export function SectionMotif({kind,className=''}:{kind:'provenance'|'constellation';className?:string}){
 return <svg className={'section-motif '+className} data-motif={kind} viewBox="0 0 160 128" fill="none" aria-hidden="true" focusable="false">
 {kind==='provenance'?<>
 <path d="M27 43 80 16l53 27-53 28-53-28Z" stroke="var(--motif-line)" strokeWidth="1.5"/>
 <path d="m27 62 53 28 53-28M27 81l53 28 53-28M80 71v38" stroke="var(--motif-line)" strokeWidth="1.5"/>
 <path d="m49 43 31 16 31-16M80 16v18" stroke="var(--orange)" strokeWidth="2"/>
 <circle cx="80" cy="43" r="9" stroke="var(--orange)" strokeWidth="2"/><path d="m76 43 3 3 5-6" stroke="var(--orange)" strokeWidth="2"/>
 <circle cx="27" cy="81" r="3" fill="var(--text)"/><circle cx="133" cy="81" r="3" fill="var(--text)"/>
 </>:<>
 <ellipse cx="80" cy="64" rx="61" ry="42" stroke="var(--motif-line)" strokeWidth="1.2" strokeDasharray="2 6"/>
 <path d="m29 77 31-38 39 45 28-41M29 77l70 7M60 39l67 4" stroke="var(--motif-line)" strokeWidth="1.5"/>
 <path d="m60 39 39 45 28-41" stroke="var(--orange)" strokeWidth="2"/>
 {[[29,77],[60,39],[99,84],[127,43]].map(([cx,cy],i)=><circle key={i} cx={cx} cy={cy} r={i===2?6:4} fill="var(--bg)" stroke={i===2?'var(--orange)':'var(--text)'} strokeWidth="2"/>)}
 <circle cx="99" cy="84" r="13" stroke="var(--orange)" strokeWidth="1"/>
 </>}
 </svg>;
}
