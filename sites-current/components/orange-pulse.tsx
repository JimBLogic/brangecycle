'use client';
import {useEffect,useRef} from 'react';
import {installOrangePulse} from '../lib/orange-pulse';
export function OrangePulse(){const root=useRef<HTMLDivElement>(null);useEffect(()=>{const node=root.current;if(!node)return;const cleanup=installOrangePulse(document,window,node);node.dataset.ready='true';return()=>{delete node.dataset.ready;cleanup();};},[]);return <div ref={root} className="orange-pulse-layer" aria-hidden="true"/>;}
