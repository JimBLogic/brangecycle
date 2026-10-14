'use client';
import {useState} from 'react';
import type {Locale} from '../lib/economics/types';
import {say} from '../lib/routes';
export function ShellControls({locale}:{locale:Locale}){const [light,setLight]=useState(false);return <button className="icon-button" aria-label={say(locale,'Cambiar tema claro u oscuro','Toggle light or dark theme')} onClick={()=>{const next=document.documentElement.dataset.theme!=='light';document.documentElement.dataset.theme=next?'light':'dark';setLight(next);try{localStorage.setItem('brangecycle:theme',next?'light':'dark');}catch{/* Theme still works for this session. */}}}>{light?'◐':'◑'}</button>}
