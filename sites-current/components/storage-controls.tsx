'use client';
import {useState} from 'react';
import type {Locale} from '../lib/economics/types';
import {say} from '../lib/routes';
import {resetThemePreference} from '../lib/theme';
export function StorageControls({locale}:{locale:Locale}){
 const [message,setMessage]=useState('');
 return <section className="storage-controls"><h2>{say(locale,'Tus controles','Your controls')}</h2><div className="actions">
 <button className="button secondary" onClick={()=>{const removed=resetThemePreference();setMessage(say(locale,removed?'Apariencia restablecida: oscuro por defecto.':'Apariencia restablecida para esta visita; el navegador bloquea el almacenamiento.',removed?'Appearance reset: dark by default.':'Appearance reset for this visit; browser storage is blocked.'));}}>{say(locale,'Restablecer apariencia','Reset appearance')}</button>
 <button className="button secondary" onClick={()=>{try{localStorage.removeItem('brangecycle:radar');window.dispatchEvent(new StorageEvent('storage',{key:'brangecycle:radar',newValue:null}));setMessage(say(locale,'Radar local borrado.','Local Radar cleared.'));}catch{setMessage(say(locale,'El navegador bloquea el acceso al almacenamiento.','The browser blocks storage access.'));}}}>{say(locale,'Borrar Radar local','Clear local Radar')}</button>
 </div><p role="status" aria-live="polite">{message}</p><p>{say(locale,'Estos controles afectan a las preferencias de este navegador. La sesión de acceso privado se gestiona por separado.','These controls affect this browser’s preferences. The private sign-in session is managed separately.')}</p></section>;
}
