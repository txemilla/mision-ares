/* ARES · Terminal 06 · navegación y orden de parada del banco docente.
 * Reutiliza el marco físico, sesión y telemetría del terminal 05.
 * El Worker autoriza y persiste la orden; el cliente no modifica la simulación. */
window.AresConsolaReactor=(()=>{
 'use strict';
 const C={text:'#a2e8ad',dim:'#78b987',wire:'#386c44',bg:'#030805'};
 const general={name:'GENERAL',title:'RN-300 / BR-90',draw:(ctx,mark)=>window.AresReactorDetalle.draw(ctx,mark)};
 const control={name:'CONTROL',title:'PARADA / RECUPERACIÓN'};
 let active=0,mode='page',visible=false,phase='idle',message='',tone='',receipt=null,readAtSend=null,kind=null,version=null,lastShip=null;
 const canvas=()=>document.getElementById('reactorSynoptic');
 const docente=()=>typeof selectedShip==='string'&&selectedShip==='ARES-00';
 const pages=()=>[general,control];
 const el=id=>document.getElementById(id);
 function status(){
  const t=window.AresTelemetria;
  if(t?.status==='LECTURA REMOTA'&&(!t.authorized||t.data?.nave?.id!==selectedShip))return 'IDENTIFICACIÓN REQUERIDA';
  return t?.status||'SIN CONEXIÓN';
 }
 function current(){
  const t=window.AresTelemetria;
  const connected=t?.authorized&&t.status==='LECTURA REMOTA'&&t.data?.nave?.id===selectedShip;
  const s=connected?t.data.energia?.estado:null;
  const f=connected?t.data.balance?.fisica:null;
  const stop=s?.rn300?.parada_ensayo;
  const r=s?.rn300?.recuperacion_estrategica;
  const cancelRecovery=connected&&docente()&&['PENDIENTE','ACTIVA'].includes(r?.estado);
  const ready=cancelRecovery|| (connected&&!docente()?!!(s?.reactor&&s.profile==='N'):!!(s?.reactor&&s.profile==='N'&&!s.interrupcion_reloj&&s.rn300&&
   f?.estado==='ENSAYO_NORMAL'&&(!stop||stop.estado==='RECUPERADA')&&
   Array.isArray(s.scheduled)&&s.scheduled.length===0&&
   Array.isArray(s.faults)&&s.faults.length===0&&s.settings&&Object.keys(s.settings).length===0&&
   ['A','B','E'].every(r=>s.net?.[r]===true)));
  const recoveryReady=connected&&!docente()?!!(!s?.reactor&&s?.profile==='N'):!!(connected&&!s?.reactor&&s?.profile==='N'&&
    ['ACTIVA','REPOSO'].includes(stop?.estado)&&!['PENDIENTE','ACTIVA'].includes(r?.estado)&&
    !stop?.rearranque_pendiente&&
    Number.isSafeInteger(t.data.nave.version_estado)&&
    (!s.interrupcion_reloj||['RN300_DEFICIT_RESPALDO','RN300_AUXILIAR_SIN_SUMINISTRO','SUMINISTRO_INSUFICIENTE','RECUPERACION_RESERVA_INSUFICIENTE'].includes(s.interrupcion_reloj.motivo)));
  return {t,connected,s,f,stop,ready,recoveryReady,r};
 }
 function renderControl(show){
  const panel=el('reactorControlPanel');if(!panel)return;
  panel.hidden=!show;if(!show)return;
  const {t,connected,s,stop,ready,recoveryReady,r}=current();
  const state=el('reactorControlState'), info=el('reactorControlInfo');
  const request=el('reactorRequestStop'), confirm=el('reactorConfirmStop'), cancel=el('reactorCancelStop');
  const msg=el('reactorControlMessage');
  const stopLabels={PENDIENTE:'PARADA PENDIENTE',ACTIVA:'PARADA EN CURSO',REPOSO:'REACTOR EN REPOSO',RECUPERACION:'RECUPERACIÓN EN CURSO',RECUPERADA:'OPERACIÓN NORMAL RECUPERADA'};
  const rLabels={PENDIENTE:'RECUPERACIÓN AUTORIZADA',ACTIVA:'RECUPERACIÓN VIRTUAL ACTIVA',FINALIZADA:'RECUPERACIÓN FINALIZADA',INTERRUMPIDA:'RECUPERACIÓN INTERRUMPIDA'};
  const offered=connected&&(s?.reactor||['PENDIENTE','ACTIVA'].includes(r?.estado))?'parada':'recuperacion';
  const can=offered==='parada'?ready:recoveryReady;
  const fmt=v=>Number.isFinite(v)?v.toLocaleString('es-ES',{maximumFractionDigits:2}):'N/D';
  const energy=Array.isArray(s?.banks)&&s.banks.every(Number.isFinite)?s.banks.reduce((a,b)=>a+b,0):null;
  const p=t?.data?.parametros,eta=p?.BAT_ETA_DESCARGA;
  state.textContent='RN-300 · '+(connected?(rLabels[r?.estado]&&(r?.estado==='FINALIZADA'?s?.reactor&&stop?.estado==='RECUPERADA':!s?.reactor)?rLabels[r.estado]:stopLabels[stop?.estado]||(s?.reactor?'OPERATIVO':'DETENIDO')):'SIN LECTURA AUTORIZADA');
  state.className=connected&&['PENDIENTE','ACTIVA'].includes(r?.estado)?'pending':'';
  if(!connected)info.textContent='Conecta o actualiza la telemetría mediante el identificador de nave.';
  else if(!docente())info.textContent='Modelo energético de la tripulación. La orden modifica únicamente el estado virtual de tu nave.';
  else if(r?.estado==='PENDIENTE')info.textContent='Orden guardada. Evolucionará cuando transcurra tiempo simulado.';
  else if(r?.estado==='ACTIVA')info.textContent='Perfil virtual 5 kW · almacenada '+fmt(energy)+' kWh · consumo acumulado '+fmt(r.consumo_kWh)+' kWh · generación '+fmt(r.generacion_kWh)+' kWh.';
  else if(r?.estado==='FINALIZADA'&&s?.reactor)info.textContent='Reserva estratégica restablecida. Consumo virtual '+fmt(r.consumo_kWh)+' kWh · descarga '+fmt(r.descarga_kWh)+' kWh.';
  else if(recoveryReady)info.textContent='Recuperación virtual: 5 kW · almacenada '+fmt(energy)+' kWh · útil '+fmt(energy===null||!Number.isFinite(eta)?null:energy*eta)+' kWh.';
  else if(stop?.estado==='PENDIENTE')info.textContent='Orden registrada. Se iniciará al avanzar el reloj simulado.';
  else if(ready)info.textContent='Orden disponible: parada programada.';
  else info.textContent='Estado incompatible con una nueva orden. Revisa la telemetría y las condiciones del equipo.';
  if(phase==='confirm'&&(!connected||kind!==offered||!can)){
    phase='idle';message='LECTURA CAMBIADA · confirma de nuevo';tone='pending';
  }
  if((phase==='done'||phase==='uncertain')&&connected&&t.data!==readAtSend){
    const registered=!docente()?s?.reactor===(kind==='recuperacion'):kind==='recuperacion'?r?.solicitada_h===receipt?.tiempo_simulado_h||['PENDIENTE','ACTIVA'].includes(r?.estado):stop?.origen==='TERMINAL_06'&&['PENDIENTE','ACTIVA','REPOSO','RECUPERACION'].includes(stop?.estado);
    if(registered){message='ORDEN VERIFICADA';tone='ok';}
    else if(phase==='uncertain'){message='LECTURA ACTUALIZADA · verifica el estado antes de repetir';tone='pending';}
    phase='idle';
  }
  if(phase==='confirm')info.textContent=kind==='recuperacion'?'¿Confirmas la recuperación virtual de tu nave? No se cambiará el reloj con esta orden.':'¿Confirmas la parada programada? Se ejecutará al avanzar el reloj simulado.';
  request.textContent=offered==='parada'?(['PENDIENTE','ACTIVA'].includes(r?.estado)?'INTERRUMPIR RECUPERACIÓN':'SOLICITAR PARADA'):'SOLICITAR RECUPERACIÓN';
  confirm.textContent=kind==='recuperacion'?'CONFIRMAR RECUPERACIÓN':'CONFIRMAR PARADA';
  request.hidden=phase==='confirm';request.disabled=!can||!!t?.busy||phase!=='idle';
  confirm.hidden=phase!=='confirm';confirm.disabled=!can||!!t?.busy;
  cancel.hidden=phase!=='confirm';
  msg.textContent=message;msg.className=tone;
 }
 function render(){
  const pulse=points=>window.AresSinoptico?.updateFlowLayer(points,'reactorFlowPulse');
  const c=canvas();if(!visible||!c||c.hidden){pulse([]);renderControl(false);return;}
  const ps=pages();if(active>=ps.length)active=0;
  renderControl(mode==='page'&&ps[active]===control);
  const ctx=c.getContext('2d');if(!ctx){pulse([]);return;}
  const pulses=[];
  const mark=(x,y,dx,dy,value)=>{if(Number.isFinite(value)&&value>1e-6)pulses.push([x,y,dx,dy,7,4]);};
  ctx.clearRect(0,0,c.width,c.height);ctx.save();
  function text(s,x,y,size=17,align='left',color=C.text){
   ctx.font=size+'px monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);
  }
  function line(y){ctx.strokeStyle=C.wire;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(24,y);ctx.lineTo(936,y);ctx.stroke();}
  text('TERMINAL 06 // '+(mode==='menu'?'ÍNDICE':mode==='help'?'AYUDA':ps[active].title),24,36,20);
  line(52);
  text('CONTROL DEL REACTOR · '+selectedShip,24,76,15,'left',C.dim);
  text(status(),936,76,15,'right',C.dim);
  if(mode==='menu'){
   ps.forEach((p,i)=>text((i===active?'› ':'  ')+String(i+1).padStart(2,'0')+' · '+p.title,48,136+i*48,22));
   text('FLECHAS: SELECCIONAR · ÍNDICE: ABRIR',48,198+ps.length*48,17,'left',C.dim);
  }else if(mode==='help'){
   const lines=[
    'FLECHAS: cambiar pantalla disponible',
    'ÍNDICE: mostrar o cerrar la lista de pantallas',
    'AYUDA: mostrar u ocultar estas instrucciones',
    'IDENTIFICADOR DE NAVE: conectar / actualizar',
    'VOLVER: regresar al armario 06',
    'La consulta de datos no modifica el estado de simulación.',
    'CONTROL: parada y recuperación virtual con confirmación.'
   ];
   lines.forEach((s,i)=>text(s,40,130+i*48,18));
  }else if(ps[active].draw)ps[active].draw(ctx,mark);
  const width=Math.min(150,912/ps.length);
  ps.forEach((p,i)=>{
   const x=24+i*width;
   if(i===active){ctx.fillStyle=C.text;ctx.fillRect(x,610,width-2,26);}
   text(p.name,x+(width-2)/2,628,15,'center',i===active?C.bg:C.text);
  });
  text(String(active+1).padStart(2,'0')+' / '+String(ps.length).padStart(2,'0'),936,628,15,'right',C.dim);
  ctx.restore();
  pulse(pulses);
 }
 el('reactorTelemetryForm').addEventListener('submit',async e=>{
  e.preventDefault();const input=el('reactorTelemetryKey'), key=input.value;input.value='';
  if(await window.AresTelemetria.login(key))el('reactorTelemetryLogin').close();
  else el('reactorTelemetryError').textContent='No se pudo identificar la nave.';
 });
 el('reactorRequestStop').addEventListener('click',()=>{
  const {s,t,ready,recoveryReady}=current();
  if(!visible||mode!=='page'||pages()[active]!==control||t?.busy||phase!=='idle'||!(ready||recoveryReady))return;
  kind=ready?'parada':'recuperacion';version=t.data?.nave?.version_estado;
  phase='confirm';message='CONFIRMACIÓN REQUERIDA · ORDEN NO ENVIADA';tone='pending';render();
  el('reactorConfirmStop').focus();
 });
 el('reactorCancelStop').addEventListener('click',()=>{
  if(phase!=='confirm')return;
  phase='idle';message='Operación cancelada. No se ha enviado ninguna orden.';tone='';render();
 });
 el('reactorConfirmStop').addEventListener('click',async()=>{
  const {t,ready,recoveryReady}=current();
  if(!visible||mode!=='page'||pages()[active]!==control||phase!=='confirm'||t?.busy||
    !(kind==='parada'?ready:recoveryReady))return;
  readAtSend=t.data;receipt=null;phase='sending';message='ENVIANDO ORDEN AL SERVIDOR…';tone='pending';render();
  try{
   receipt=kind==='recuperacion'?await window.AresTelemetria.solicitarRecuperacion(version):await window.AresTelemetria.solicitarParada();
   phase='done';message='ORDEN CONFIRMADA · REGISTRADA';tone='ok';
  }catch(err){
   if(err.status){phase='idle';message='ORDEN RECHAZADA · '+err.message;tone='error';}
   else{phase='uncertain';message='ESTADO DE LA ORDEN NO CONFIRMADO · '+err.message;tone='error';}
  }finally{render();}
 });
 function resetConfirmation(){
  if(phase==='confirm'){phase='idle';message='';tone='';}
 }
 function show(on){if(lastShip!==selectedShip){phase='idle';message='';tone='';receipt=null;readAtSend=null;kind=null;lastShip=selectedShip;}visible=on;active=0;mode='page';resetConfirmation();const c=canvas();if(c)c.hidden=!on;render();}
 function action(a){
  if(!visible)return;
  if(a==='connect'){
   if(window.AresTelemetria.authorized)window.AresTelemetria.refresh();
   else{el('reactorTelemetryKey').value='';el('reactorTelemetryError').textContent='';el('reactorTelemetryLogin').showModal();}
  }else if(a==='prev'||a==='next'){
   const ps=pages();active=(active+(a==='next'?1:ps.length-1))%ps.length;
   if(mode==='help')mode='page';resetConfirmation();
  }else if(a==='menu'){mode=mode==='menu'?'page':'menu';resetConfirmation();}
  else if(a==='help'){mode=mode==='help'?'page':'help';resetConfirmation();}
  render();
 }
 return {show,render,action};
})();
