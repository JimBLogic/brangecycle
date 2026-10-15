import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {DataStatus} from '../components/data-status.tsx';

const at='2026-10-15T08:45:00.000Z';
const edition={id:'bc-111111111111111111111111',committedAt:'2026-10-13T16:26:11.000Z',observations:{},status:'PROVISIONAL'};
const job=(status,unchanged)=>({id:status,started_at:'2026-10-15T08:30:00.000Z',completed_at:at,status,snapshot_id:edition.id,upstream_requests:12,payload_json:JSON.stringify({unchanged,providers:20,failed:status==='COMPLETED'?0:2}),last_verified_at:status==='COMPLETED'?at:'2026-10-13T16:26:11.000Z'});
const base={edition,checks:[],events:[],editions:[{id:edition.id,committed_at:edition.committedAt,status:edition.status}],now:Date.parse('2026-10-15T09:00:00.000Z')};
const render=(locale,run)=>renderToStaticMarkup(React.createElement(DataStatus,{...base,locale,run,runs:run?[run]:[]}));

test('Spanish first-edition view distinguishes a completed no-change check from a new snapshot',()=>{
 const html=render('es',job('COMPLETED',true));
 assert.match(html,/Las fuentes se comprobaron y no hubo novedades/);
 assert.match(html,/Sólo existe una edición guardada/);
 assert.match(html,/Última verificación completa/);
 assert.match(html,/Cloudflare D1/);
 assert.match(html,/No está programado/);
 assert.doesNotMatch(html,/Próxima ejecución el/);
});
test('Spanish failed latest attempt shows error, older verification and no claims of automatic schedule',()=>{
 const html=render('es',job('FAILED',false));
 assert.match(html,/La última comprobación falló/);
 assert.match(html,/Desactivada por límite de tareas/);
 assert.match(html,/Fallida/);
 assert.match(html,/13 oct/);
});
test('English data status is localized and has no invented scheduler execution',()=>{
 const html=render('en',job('COMPLETED',true));
 assert.match(html,/Is data collection running/);
 assert.match(html,/Last fully successful check/);
 assert.match(html,/Not scheduled/);
 assert.match(html,/Only one edition exists/);
});
test('no stored run is explained explicitly, not misreported as healthy',()=>{
 const html=render('es',null);
 assert.match(html,/No hay comprobaciones completadas registradas/);
 assert.match(html,/Sin éxito verificable/);
});

test('unreadable D1 history must not claim there have never been executions',()=>{
 const html=renderToStaticMarkup(React.createElement(DataStatus,{...base,locale:'es',run:null,runs:[],historyUnavailable:true}));
 assert.match(html,/El historial de D1 no está disponible/);
 assert.match(html,/No se ha podido determinar el estado de las verificaciones/);
 assert.doesNotMatch(html,/No hay comprobaciones completadas registradas/);
});
test('zero-request completion is disclosed as insufficient verification evidence',()=>{
 const missing={...job('COMPLETED',true),upstream_requests:0};
 const html=render('es',missing);
 assert.match(html,/no existe evidencia suficiente de consultas a proveedores/);
});
