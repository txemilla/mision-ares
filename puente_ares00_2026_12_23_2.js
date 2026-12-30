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
 const state=clockData?.reloj?.estado;
 const expected={iniciar:'NO_INICIADO',pausar:'ACTIVO',reanudar:'PAUSADO'};
 clockEl('clockControls').querySelectorAll('button').forEach(b=>b.disabled=clockBusy||!active);
 clockEl('clockControls').querySelectorAll('[data-master]').forEach(b=>{
  b.disabled=clockBusy||!active||state!==expected[b.dataset.master]||(b.dataset.master==='reanudar'&&clockData?.sincronizacion_pendiente);
 });
 clockEl('clockControls').querySelectorAll('[data-ship-action]').forEach(b=>b.disabled=clockBusy||!active||!clockData);
 clockEl('clockAdvance').disabled=clockBusy||!active||state!=='PAUSADO'||!!clockData?.sincronizacion_pendiente;
 const ship=clockData?.naves?.find(n=>n.id===clockEl('clockTrialShip').value);
 const individualReason=clockIndividualReason(ship);
 clockEl('clockTrial').disabled=clockBusy||!active||!!individualReason;
 clockEl('clockTrialShip').disabled=clockBusy||!active||!clockData;
 clockEl('clockTrialDuration').disabled=clockBusy||!active;
 clockEl('clockTrialUnit').disabled=clockBusy||!active;
 clockEl('clockTrialInfo').textContent=individualReason||(ship.id==='ARES-00'?'ARES-00 · avance físico independiente.':'Desfase disponible: '+clockDuration(Math.max(0,ship.desfase_fisico_segundos)));
 clockEl('clockTrialCancel').disabled=!trialRunning;
}
function clockIndividualReason(ship){
 if(!clockData||!ship)return 'Selecciona una nave y actualiza la lectura.';
 if(!Number.isFinite(ship.desfase_fisico_segundos))return 'Actualiza el Worker a la nueva versión.';
 if(clockData.reloj.estado!=='PAUSADO')return 'Pausa el reloj maestro.';
 if(ship.id==='ARES-00'){
  if(clockData.naves.some(n=>n.id!==ship.id&&!n.reloj_pausado))return 'Pausa las demás naves antes de avanzar ARES-00.';
  if(!ship.reloj_pausado&&ship.segundos_pendientes>0.00001)return 'Sincroniza ARES-00 antes del avance individual.';
 }else{
  if(!ship.reloj_pausado)return 'Pausa individualmente esta nave.';
  if(ship.desfase_fisico_segundos<=0.00001)return 'Nave al día con el reloj maestro.';
 }
 return '';
}
async function clockRequest(path,{method='GET',body,credential=clockToken}={}){
 const headers={'Authorization':'Bearer '+credential};
 if(body!==undefined)headers['Content-Type']='application/json';
 const response=await fetch(clockAPI+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
 let data;try{data=await response.json();}catch{throw Error('Respuesta inválida (HTTP '+response.status+')');}
 if(!response.ok){if(response.status===401&&path!=='/api/login'){clockToken=null;clockExpiry=0;clockData=null;}throw Error('HTTP '+response.status+' · '+(data.error||'Error del servidor'));}
 return data;
}
function clockDuration(s){
 const total=Math.max(0,Math.floor((Number(s)||0)+0.00001));
 const d=Math.floor(total/86400),h=Math.floor(total%86400/3600),m=Math.floor(total%3600/60),sec=total%60;
 return (d?d+' d ':'')+[h,m,sec].map(x=>String(x).padStart(2,'0')).join(':');
}
function clockRender(data){
 clockData=data;
 clockEl('clockState').textContent=data.reloj.estado;
 clockEl('clockTime').textContent=clockDuration(data.reloj.tiempo_actual);
 clockEl('clockFactor').textContent='×'+data.reloj.factor_tiempo;
 const selector=clockEl('clockTrialShip'), previous=selector.value;
 selector.replaceChildren();
 for(const n of data.naves){
  const option=document.createElement('option');option.value=n.id;option.textContent=n.id;selector.append(option);
 }
 if(data.naves.some(n=>n.id===previous))selector.value=previous;
 else if(data.naves.some(n=>n.id==='ARES-00'))selector.value='ARES-00';
 const fleet=clockEl('clockFleet');fleet.replaceChildren();
 for(const n of data.naves){
  const tr=document.createElement('tr');
  for(const val of [n.id,clockDuration(n.tiempo_simulado*3600),clockDuration(n.segundos_pendientes),Number.isFinite(n.desfase_fisico_segundos)?(Math.abs(n.desfase_fisico_segundos)<=0.00001?'AL DÍA':(n.desfase_fisico_segundos<0?'ADELANTO ':'ATRASO ')+clockDuration(Math.abs(n.desfase_fisico_segundos))):'N/D',n.reloj_pausado?'PAUSADA':'NO PAUSADA']){
   const td=document.createElement('td');td.textContent=val;tr.append(td);
  }
  const ops=document.createElement('td');
  for(const [label,action] of [['SINCRONIZAR','sync'],[n.reloj_pausado?'REANUDAR':'PAUSAR',n.reloj_pausado?'reanudar':'pausar']]){
   const b=document.createElement('button');b.type='button';b.className='action';b.textContent=label;
   b.dataset.ship=n.id;b.dataset.shipAction=action;
   b.addEventListener('click',()=>clockOperation(action==='sync'?'/api/reloj/sincronizar':'/api/reloj/nave',action==='sync'?{nave_id:n.id}:{nave_id:n.id,accion:action},label+' '+n.id));ops.append(b);
  }tr.append(ops);fleet.append(tr);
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
 clockEl('clockTitle').textContent=mode==='fleet'?'ARES-00 // SUPERVISIÓN DE LA FLOTA':'ARES-00 // RELOJ MAESTRO';
 clockUI();clockMessage(clockAuthorized()?'Consultando estado…':'Introduce la clave docente.');
 clockEl('clockTerminal').showModal();
 if(clockAuthorized())clockRun(async()=>{await clockRefresh();clockMessage('Lectura actualizada.');});
}
async function clockOperation(path,body,label){
 if(!clockAuthorized()||clockBusy)return;
 if(path!=='/api/reloj/sincronizar'&&!confirm('Confirmar operación docente: '+label+'?'))return;
 await clockRun(async()=>{
  clockMessage('Ejecutando '+label+'…');
  const r=await clockRequest(path,{method:'POST',body});
  const summary=[r.mensaje||'Orden aceptada por el servidor.'];
  if(r.interrumpida)summary.push('INCIDENCIA: '+(r.motivo||'interrupción'));
  if(r.segundos_pendientes>0)summary.push('Atraso restante: '+clockDuration(r.segundos_pendientes));
  for(const n of (r.naves||[]))if(n.interrumpida)summary.push(n.nave_id+': '+(n.motivo||'interrupción'));
  try{await clockRefresh();}catch(e){summary.push('La orden fue aceptada; no se pudo actualizar la lectura: '+e.message);clockData=null;}
  clockMessage(summary.join('\n'));
 });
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
document.querySelectorAll('[data-master]').forEach(b=>b.addEventListener('click',()=>clockOperation('/api/reloj/accion',{accion:b.dataset.master},b.textContent)));
clockEl('clockRefresh').addEventListener('click',()=>clockRun(async()=>{await clockRefresh();clockMessage('Lectura actualizada.');}));
clockEl('clockAdvance').addEventListener('click',()=>{
 const segundos=Number(clockEl('clockSeconds').value);
 if(!Number.isInteger(segundos)||segundos<1||segundos>14400){clockMessage('Introduce entre 1 y 14.400 segundos.');return;}
 clockOperation('/api/reloj/avanzar',{segundos},'AVANCE DE '+segundos+' s');
});
clockEl('clockLogout').addEventListener('click',()=>clockRun(closeClockSession));
// Supervisión docente de solo lectura; el Cron de Cloudflare realiza los avances.
function clockAutoRead(){
 if(!clockEl('clockTerminal').open || document.hidden || clockBusy)return;
 if(clockToken && !clockAuthorized()){clockToken=null;clockExpiry=0;clockData=null;clockEl('clockFleet').replaceChildren();clockUI();clockMessage('Sesión docente caducada. Identifícate de nuevo.');return;}
 if(clockAuthorized())clockRun(async()=>{await clockRefresh();clockMessage('Lectura automática actualizada.');});
}
setInterval(clockAutoRead,60000);
document.addEventListener('visibilitychange',clockAutoRead);

clockEl('clockTrialShip').addEventListener('change',clockUI);
// Unidad explícita para evitar convertir fracciones de hora o mezclar el
// avance del maestro con el avance individual. El servidor recibe segundos.
clockEl('clockTrialUnit').addEventListener('change',()=>{
 const field=clockEl('clockTrialDuration'),hours=clockEl('clockTrialUnit').value==='h';
 field.max=hours?'48':'3600';
 field.value=hours?'1':'60';
});
clockEl('clockTerminal').addEventListener('close',()=>{if(trialRunning)trialCancel=true;});
clockEl('clockTrialCancel').addEventListener('click',()=>{trialCancel=true;clockMessage('Deteniendo al finalizar el tramo actual…');});
clockEl('clockTrial').addEventListener('click',()=>{
 const unit=clockEl('clockTrialUnit').value;
 const duration=Number(clockEl('clockTrialDuration').value);
 const max=unit==='h'?48:3600;
 const ship=clockData?.naves?.find(n=>n.id===clockEl('clockTrialShip').value);
 if(!['s','h'].includes(unit)||!Number.isInteger(duration)||duration<1||duration>max){
  clockMessage(unit==='h'?'Introduce entre 1 y 48 horas enteras.':'Introduce entre 1 y 3600 segundos enteros.');return;
 }
 if(!clockAuthorized()||clockBusy)return;
 const blocker=clockIndividualReason(ship);
 if(blocker){clockMessage(blocker);return;}
 const id=ship.id, limit=duration*(unit==='h'?3600:1);
 const intended=id==='ARES-00'?limit:Math.min(limit,ship.desfase_fisico_segundos);
 if(!confirm('Confirmar avance individual de '+id+' hasta '+clockDuration(intended)+' sin mover el reloj maestro?'))return;
 const initialClockVersion=clockData.reloj.version;
 let version=ship.version_estado;
 trialRunning=true;trialCancel=false;
 clockRun(async()=>{
  let done=0,reason='';
  try{
   while(done<limit-0.00001&&!trialCancel&&clockAuthorized()&&clockEl('clockTerminal').open){
    const segundos=Math.min(3600,Math.max(1,Math.ceil(limit-done-0.00001)));
    const r=await clockRequest('/api/reloj/avance-individual',{method:'POST',body:{
     nave_id:id,segundos,confirmar:true,version_estado:version,version_reloj:initialClockVersion
    }});
    if(!Number.isFinite(r.segundos_avanzados)||r.segundos_avanzados<0||r.segundos_avanzados>segundos+0.00001||
       !Number.isSafeInteger(r.version_estado)||r.nave_id!==id)throw Error('Respuesta inválida; actualiza la lectura antes de continuar.');
    done+=r.segundos_avanzados;version=r.version_estado;
    clockMessage('Avance '+id+': '+clockDuration(done)+' / '+clockDuration(intended)+' · H₂ '+r.h2.toFixed(2)+' kg · O₂ '+r.o2.toFixed(2)+' kg');
    if(r.interrumpida){reason='INCIDENCIA: '+r.motivo;break;}
    if(r.alcanzado_maestro){reason='TIEMPO MAESTRO ALCANZADO';break;}
    if(r.segundos_avanzados<=0.00001)throw Error('El servidor no ha avanzado el tiempo.');
   }
   if(!reason)reason=trialCancel||!clockEl('clockTerminal').open?'DETENIDO':!clockAuthorized()?'SESIÓN CADUCADA':'COMPLETADO';
   await clockRefresh();
   clockMessage(id+': '+clockDuration(done)+' · '+reason);
  }catch(e){
   // Nunca repetir automáticamente una petición cuyo resultado pueda ser incierto.
   try{await clockRefresh();}catch{clockData=null;}
   clockMessage(id+': '+clockDuration(done)+' confirmado(s) · '+(e.message||'Error de conexión')+' · Revisa la lectura antes de continuar.');
  }finally{trialRunning=false;}
 });
});
