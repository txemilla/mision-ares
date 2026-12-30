'use strict';
// Este archivo no almacena claves ni tokens fuera de la memoria de la página.
const teacherBridgeZones=[
 {x:0,y:52,w:13.9,h:19,t:'Comunicaciones',mode:'comms'},
 {x:14,y:45,w:13.7,h:14,t:'Supervisión de la flota',mode:'fleet'},
 {x:27.8,y:45.7,w:13.9,h:14,t:'Gestión de incidencias',mode:'incidents'},
 {x:41.7,y:42.5,w:14.1,h:16.5,t:'Reloj maestro y control de misión',mode:'clock'},
 {x:56,y:45.7,w:14.3,h:13,t:'Seguimiento de trayectorias',mode:'trajectory'},
 {x:70.5,y:45,w:14.3,h:14,t:'Telemetría de las naves',mode:'telemetry'},
 {x:86,y:52,w:14,h:20,t:'MAIA',mode:'maia'}
];
function configureBridge(){
 const img=document.getElementById('bridgeImage'), root=document.getElementById('bridgeHotspots');
 const teacher=selectedShip==='ARES-00';
 img.src=teacher?'images/puente/puente_ares00_hangar_2026_12_22.webp':'images/puente/puente.7f39ebbb0ad4.webp';
 img.alt=teacher?'Puente ARES-00 en hangar terrestre':'Puente de mando de ARES-01';
 document.getElementById('bridge').setAttribute('aria-label','Puente de mando de '+selectedShip);
 document.getElementById('bridgeHint').textContent=teacher?'Selecciona cualquiera de las siete consolas.':'Haz clic en las pantallas centrales para abrir MAIA.';
 root.replaceChildren();
 const zones=teacher?teacherBridgeZones:[{x:30,y:29,w:42,h:43,t:'Consola MAIA',mode:'maia'}];
 zones.forEach(z=>{
  const b=document.createElement('button');b.type='button';b.className='hotspot';
  Object.assign(b.style,{left:z.x+'%',top:z.y+'%',width:z.w+'%',height:z.h+'%'});
  b.title=z.t;b.setAttribute('aria-label',z.t);
  b.addEventListener('click',()=>bridgeConsole(z.mode,z.t));root.append(b);
 });
}
function bridgeConsole(mode,title){
 if(mode==='maia'){openConsole();return;}
 if(selectedShip!=='ARES-00')return;
 if(mode==='clock'||mode==='fleet'){openClockTerminal(mode);return;}
 const messages={
  comms:'Terminal reservado para comunicaciones. Sistema aún no implementado.',
  incidents:'Gestión de incidencias. La programación y reparación desde terminal están pendientes de API; las interrupciones del reloj aparecen al sincronizar o avanzar.',
  trajectory:'Seguimiento de trayectorias. Modelo orbital y navegación pendientes de desarrollo.',
  telemetry:'Telemetría de la flota. La persistencia completa de medidas y su consulta están pendientes. Los tiempos y atrasos se consultan en Supervisión de la flota.'
 };
 document.getElementById('bridgeInfoTitle').textContent='ARES-00 // '+title.toUpperCase();
 document.getElementById('bridgeInfoText').textContent=messages[mode];
 document.getElementById('bridgeInfo').showModal();
}
const clockAPI='https://ares-motor.morales-chema.workers.dev';
let trialRunning=false,trialCancel=false;
let clockToken=null,clockBusy=false,clockData=null,clockExpiry=0;
const clockEl=id=>document.getElementById(id);
function clockMessage(s){clockEl('clockMessage').textContent=s;}
function clockAuthorized(){return !!clockToken&&Date.now()/1000<clockExpiry&&selectedShip==='ARES-00';}
function clockUI(){
 const active=clockAuthorized();
 clockEl('clockLogin').hidden=active;clockEl('clockControls').hidden=!active;
 clockEl('clockLogin').querySelector('button').disabled=clockBusy;
 clockEl('clockControls').querySelectorAll('button,select,input').forEach(b=>b.disabled=clockBusy||!active);
 for(const id of ['clockMarcha','clockPausa','clockTrial'])clockEl(id).disabled=clockBusy||!active||!clockData;
 clockEl('clockTrialCancel').disabled=!trialRunning;
}
async function clockRequest(path,{method='GET',body,credential=clockToken}={}){
 const headers={'Authorization':'Bearer '+credential};
 if(body!==undefined)headers['Content-Type']='application/json';
 const response=await fetch(clockAPI+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
 let data;try{data=await response.json();}catch{throw Error('Respuesta inválida (HTTP '+response.status+')');}
 if(!response.ok){if(response.status===401&&path!=='/api/login'){clockToken=null;clockExpiry=0;clockData=null;}throw Error(data.error||'Error del servidor');}
 return data;
}
function clockDuration(s){
 const total=Math.max(0,Math.floor((Number(s)||0)+0.00001));
 const d=Math.floor(total/86400),h=Math.floor(total%86400/3600),m=Math.floor(total%3600/60),sec=total%60;
 return (d?d+' d ':'')+[h,m,sec].map(x=>String(x).padStart(2,'0')).join(':');
}
let clockReadAt=0;
function clockRender(data){
 clockData=data;clockReadAt=Date.now();
 const selector=clockEl('clockTrialShip'), previous=selector.value;
 selector.replaceChildren();
 for(const [id,label] of [['FLOTA','Toda la flota'],...data.naves.map(n=>[n.id,n.id])]){
  const option=document.createElement('option');option.value=id;option.textContent=label;selector.append(option);
 }
 selector.value=[...selector.options].some(o=>o.value===previous)?previous:'ARES-00';
 const fleet=clockEl('clockFleet');fleet.replaceChildren();
 for(const n of data.naves){
  const tr=document.createElement('tr');
  const pending=Number(n.segundos_pendientes)>0.00001;
  for(const val of [n.id,clockDuration(n.tiempo_simulado*3600),clockDuration(n.tiempo_simulado*3600+Number(n.segundos_pendientes||0)),n.reloj_pausado?'PAUSADA':data.reloj.estado==='ACTIVO'?'EN MARCHA':pending?'PAUSANDO':'PAUSADA']){
   const td=document.createElement('td');td.textContent=val;tr.append(td);
  }fleet.append(tr);
 }
 clockUI();
}
async function clockRefresh(){clockRender(await clockRequest('/api/reloj'));}
async function clockRun(work){
 if(clockBusy||selectedShip!=='ARES-00')return;
 clockBusy=true;clockUI();
 try{await work();}catch(e){clockMessage(e.message||'Error de conexión');}
 finally{clockBusy=false;clockUI();}
}
function openClockTerminal(mode){
 if(selectedShip!=='ARES-00')return;
 clockEl('clockTitle').textContent=mode==='fleet'?'ARES-00 // SUPERVISIÓN DE LA FLOTA':'ARES-00 // CONTROL TEMPORAL';
 clockUI();clockMessage(clockAuthorized()?'Consultando estado…':'Introduce la clave docente.');
 clockEl('clockTerminal').showModal();
 if(clockAuthorized())clockRun(async()=>{await clockRefresh();clockMessage('Lectura actualizada.');});
}
const postClock=(path,body)=>clockRequest(path,{method:'POST',body});
const currentShip=id=>clockData?.naves.find(n=>n.id===id);
async function settleClock(id){
 for(let i=0;i<96;i++){
  const n=currentShip(id);if(!n||n.segundos_pendientes<=0.00001||n.reloj_pausado)return;
  const r=await postClock('/api/reloj/sincronizar',{nave_id:id});
  await clockRefresh();
  if(r.interrumpida){clockMessage(id+' · INCIDENCIA: '+r.motivo);return;}
  if(r.completa)return;
 }
 throw Error('Atraso muy largo: actualiza y continúa más tarde.');
}
async function pauseShip(id){
 for(let i=0;i<96;i++){
  if(currentShip(id)?.reloj_pausado)return;
  const r=await postClock('/api/reloj/nave',{nave_id:id,accion:'pausar'});
  await clockRefresh();
  if(r.interrumpida)throw Error(id+' · INCIDENCIA: '+r.motivo);
  if(r.completa||currentShip(id)?.reloj_pausado)return;
 }
 throw Error('La pausa requiere más tiempo de cálculo; reintenta.');
}
async function pauseFleet(){
 if(clockData.reloj.estado==='ACTIVO'){
  await postClock('/api/reloj/accion',{accion:'pausar'});await clockRefresh();
 }
 for(const n of clockData.naves)await settleClock(n.id);
}
async function runSelection(id){
 await clockRefresh();
 if(id==='FLOTA'){
  const blocked=[];
  if(clockData.reloj.estado!=='ACTIVO')for(const n of clockData.naves)await settleClock(n.id);
  for(const n of clockData.naves){
   if(!n.reloj_pausado)continue;
   try{await postClock('/api/reloj/nave',{nave_id:n.id,accion:'reanudar'});}
   catch(e){blocked.push(n.id+': '+e.message);}
  }
  await clockRefresh();
  if(clockData.reloj.estado!=='ACTIVO'&&clockData.naves.some(n=>!n.reloj_pausado)){
   await postClock('/api/reloj/accion',{accion:clockData.reloj.estado==='NO_INICIADO'?'iniciar':'reanudar'});
  }
  await clockRefresh();return blocked;
 }else{
  // Si el reloj global estaba parado, conservar las demás naves
  // materializando su pausa individual antes de activar la referencia.
  if(clockData.reloj.estado!=='ACTIVO'){
   for(const n of clockData.naves)if(n.id!==id){try{await pauseShip(n.id);}catch(e){if(!currentShip(n.id)?.reloj_pausado)throw e;}}
   await settleClock(id);
   if(currentShip(id)?.reloj_pausado)await postClock('/api/reloj/nave',{nave_id:id,accion:'reanudar'});
   await clockRefresh();
   await postClock('/api/reloj/accion',{accion:clockData.reloj.estado==='NO_INICIADO'?'iniciar':'reanudar'});
  }else if(currentShip(id)?.reloj_pausado)await postClock('/api/reloj/nave',{nave_id:id,accion:'reanudar'});
 }
 await clockRefresh();
}
async function closeClockSession(){
 const token=clockToken;clockToken=null;clockExpiry=0;clockData=null;
 clockEl('clockKey').value='';clockEl('clockFleet').replaceChildren();clockUI();
 if(token){try{await clockRequest('/api/logout',{method:'POST',credential:token});clockMessage('Sesión cerrada.');}catch{clockMessage('Token eliminado localmente; no se pudo verificar la revocación en servidor.');}}
}
clockEl('clockLogin').addEventListener('submit',e=>{
 e.preventDefault();const key=clockEl('clockKey').value;clockEl('clockKey').value='';
 if(!key)return;
 clockRun(async()=>{
  const data=await clockRequest('/api/login',{method:'POST',credential:key});
  if(data.rol!=='DOCENTE'||data.nave_id!=='ARES-00'||!data.token)throw Error('El servidor no ha confirmado una sesión docente.');
  clockToken=data.token;clockExpiry=data.expira;await clockRefresh();clockMessage('Acceso docente confirmado.');
 });
});

clockEl('clockLogout').addEventListener('click',()=>clockRun(closeClockSession));
clockEl('clockMarcha').addEventListener('click',()=>clockRun(async()=>{
 const id=clockEl('clockTrialShip').value;const blocked=await runSelection(id);clockMessage('Marcha · '+id+(blocked?.length?' · No reanudadas: '+blocked.join(' · '):''));
}));
clockEl('clockPausa').addEventListener('click',()=>clockRun(async()=>{
 const id=clockEl('clockTrialShip').value;await clockRefresh();
 if(id==='FLOTA')await pauseFleet();else await pauseShip(id);
 clockMessage('Pausa · '+id);
}));
function clockAutoRead(){
 if(!clockEl('clockTerminal').open || document.hidden || clockBusy)return;
 if(clockToken && !clockAuthorized()){clockToken=null;clockExpiry=0;clockData=null;clockEl('clockFleet').replaceChildren();clockUI();clockMessage('Sesión docente caducada.');return;}
 if(clockAuthorized())clockRun(async()=>{await clockRefresh();for(const n of clockData.naves){if(!n.reloj_pausado&&n.segundos_pendientes>0.00001){const r=await postClock('/api/reloj/sincronizar',{nave_id:n.id});if(r.interrumpida)clockMessage(n.id+' · INCIDENCIA: '+r.motivo);}}await clockRefresh();});
}
setInterval(clockAutoRead,60000);
setInterval(()=>{
 if(!clockEl('clockTerminal').open||!clockAuthorized()||!clockData||clockBusy)return;
 const rows=clockEl('clockFleet').children;
 clockData.naves.forEach((n,i)=>{
  const elapsed=!n.reloj_pausado&&clockData.reloj.estado==='ACTIVO'?Math.min(60,Math.max(0,(Date.now()-clockReadAt)/1000))*clockData.reloj.factor_tiempo:0;
  if(rows[i]?.children[2])rows[i].children[2].textContent=clockDuration(n.tiempo_simulado*3600+Number(n.segundos_pendientes||0)+elapsed);
 });
},1000);
document.addEventListener('visibilitychange',clockAutoRead);
clockEl('clockTrialCancel').addEventListener('click',()=>{trialCancel=true;clockMessage('Deteniendo al finalizar el tramo actual…');});
clockEl('clockTerminal').addEventListener('close',()=>{if(trialRunning)trialCancel=true;});
clockEl('clockTrial').addEventListener('click',()=>{
 const id=clockEl('clockTrialShip').value, duration=Number(clockEl('clockTrialDuration').value);
 const limit=duration*({s:1,m:60,h:3600}[clockEl('clockTrialUnit').value]||0);
 if(!Number.isSafeInteger(limit)||limit<1||limit>172800){clockMessage('Introduce una duración entre 1 segundo y 48 horas.');return;}
 if(!confirm('Avanzar '+id+' '+clockDuration(limit)+' y dejar la selección pausada?'))return;
 trialRunning=true;trialCancel=false;
 clockRun(async()=>{
  let done=0,reason='',incidences=[];
  try{
   await clockRefresh();
   if(id==='FLOTA'){
    if(clockData.reloj.estado==='NO_INICIADO'){
     await postClock('/api/reloj/accion',{accion:'iniciar'});await clockRefresh();
    }
    await pauseFleet();
    if(clockData.naves.every(n=>n.reloj_pausado))throw Error('Todas las naves están en pausa individual. Selecciona una nave.');
   }else await pauseShip(id);
   while(done<limit-0.00001&&!trialCancel&&clockAuthorized()&&clockEl('clockTerminal').open){
    let seconds=Math.min(id==='FLOTA'?14400:3600,Math.ceil(limit-done-0.00001));
    let r;
    if(id==='FLOTA'){
     r=await postClock('/api/reloj/avanzar',{segundos:seconds});
     done+=seconds;
     const incidents=(r.naves||[]).filter(n=>n.interrumpida);
     if(incidents.length)incidences.push(...incidents.map(n=>n.nave_id+': '+n.motivo));
    }else{
     const n=currentShip(id);
     r=await postClock('/api/reloj/avance-individual',{nave_id:id,segundos:seconds,confirmar:true,version_estado:n.version_estado,version_reloj:clockData.reloj.version});
     if(!Number.isFinite(r.segundos_avanzados)||r.segundos_avanzados<0||r.segundos_avanzados>seconds+0.00001)throw Error('Respuesta inválida');
     done+=r.segundos_avanzados;
     if(r.interrumpida)reason='INCIDENCIA: '+r.motivo;
     if(!reason&&r.segundos_avanzados<=0.00001)throw Error('No se ha producido avance.');
    }
    await clockRefresh();
    clockMessage(id+' · '+clockDuration(done)+' / '+clockDuration(limit));
    if(id==='FLOTA'&&clockData.naves.every(n=>n.reloj_pausado)){reason='TODAS LAS NAVES INTERRUMPIDAS';break;}
    if(reason)break;
   }
   clockMessage(id+' · '+clockDuration(done)+' · '+(reason||(trialCancel?'DETENIDO':done>=limit-0.00001?'COMPLETADO':'INTERRUMPIDO'))+(incidences.length?' · Incidencias: '+incidences.join(' · '):''));
  }catch(e){
   try{await clockRefresh();}catch{clockData=null;}
   clockMessage(id+' · '+clockDuration(done)+' confirmado(s) · '+e.message+' · Revisa antes de repetir.');
  }finally{trialRunning=false;}
 });
});
