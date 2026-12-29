/* ARES · Terminal 06 · navegación y orden de parada del banco docente.
 * Reutiliza el marco físico, sesión y telemetría del terminal 05.
 * El Worker autoriza y persiste la orden; el cliente no modifica la simulación. */
window.AresConsolaReactor=(()=>{
 'use strict';
 const C={text:'#a2e8ad',dim:'#78b987',wire:'#386c44',bg:'#030805'};
 const general={name:'GENERAL',title:'RN-300 / BR-90',draw:ctx=>window.AresReactorDetalle.draw(ctx)};
 const control={name:'PARADA',title:'PARADA PROGRAMADA'};
 let active=0,mode='page',visible=false,phase='idle',message='',tone='',receipt=null,readAtSend=null;
 const canvas=()=>document.getElementById('reactorSynoptic');
 const docente=()=>typeof selectedShip==='string'&&selectedShip==='ARES-00';
 const pages=()=>docente()?[general,control]:[general];
 const el=id=>document.getElementById(id);
 function status(){
  if(!docente())return 'ESQUEMA · SIN MODELO VALIDADO';
  const t=window.AresTelemetria;
  if(t?.status==='LECTURA REMOTA'&&(!t.authorized||t.data?.nave?.id!=='ARES-00'))return 'IDENTIFICACIÓN REQUERIDA';
  return t?.status||'SIN CONEXIÓN';
 }
 function current(){
  const t=window.AresTelemetria;
  const connected=docente()&&t?.authorized&&t.status==='LECTURA REMOTA'&&t.data?.nave?.id==='ARES-00';
  const s=connected?t.data.energia?.estado:null;
  const f=connected?t.data.balance?.fisica:null;
  const stop=s?.rn300?.parada_ensayo;
  const ready=!!(s?.reactor&&s.profile==='N'&&!s.interrupcion_reloj&&s.rn300&&
   f?.estado==='ENSAYO_NORMAL'&&(!stop||stop.estado==='RECUPERADA')&&
   Array.isArray(s.scheduled)&&s.scheduled.length===0&&
   Array.isArray(s.faults)&&s.faults.length===0&&s.settings&&Object.keys(s.settings).length===0&&
   ['A','B','E'].every(r=>s.net?.[r]===true));
  return {t,connected,s,f,stop,ready};
 }
 function renderControl(show){
  const panel=el('reactorControlPanel');if(!panel)return;
  panel.hidden=!show;if(!show)return;
  const {t,connected,s,stop,ready}=current();
  const state=el('reactorControlState'), info=el('reactorControlInfo');
  const request=el('reactorRequestStop'), confirm=el('reactorConfirmStop'), cancel=el('reactorCancelStop');
  const msg=el('reactorControlMessage');
  const stopLabels={PENDIENTE:'ORDEN REGISTRADA · PENDIENTE DE AVANCE',ACTIVA:'PARADA EN CURSO',REPOSO:'REACTOR EN REPOSO',RECUPERACION:'RECUPERACIÓN EN CURSO',RECUPERADA:'OPERACIÓN NORMAL RECUPERADA'};
  state.textContent='RN-300 · '+(connected?(stopLabels[stop?.estado]||(s?.reactor?'OPERATIVO':'DETENIDO')):'SIN LECTURA AUTORIZADA');
  state.className=connected&&['PENDIENTE','ACTIVA','REPOSO','RECUPERACION'].includes(stop?.estado)?'pending':'';
  if(!connected)info.textContent='Conecta o actualiza la telemetría mediante el identificador de nave.';
  else if(stop?.estado==='PENDIENTE')info.textContent='La orden está guardada en D1. Se iniciará al avanzar el reloj simulado de ARES-00.';
  else if(['ACTIVA','REPOSO','RECUPERACION'].includes(stop?.estado))info.textContent='El motor físico continúa el ensayo. No se admite una segunda orden.';
  else if(!ready)info.textContent='Estado incompatible con una nueva parada programada. Revisa la telemetría.';
  else info.textContent='Parada voluntaria del banco virtual ARES-00. No es una avería ni una orden a una hora futura.';
  if(phase==='confirm'&&!connected){phase='idle';message='Sesión no autorizada. No se ha enviado ninguna orden.';tone='error';}
  if(phase==='confirm') {
   info.textContent='¿Confirmas la parada programada del RN-300? La orden se guardará en D1 y se ejecutará al avanzar el tiempo simulado.';
  }
  // Tras recibir un acuse no se permite repetir mientras la nueva lectura está pendiente.
  request.hidden=phase==='confirm';
  request.disabled=!ready||!!t?.busy||phase==='sending'||phase==='done'||phase==='uncertain';
  confirm.hidden=phase!=='confirm';
  confirm.disabled=!ready||!!t?.busy;
  cancel.hidden=phase!=='confirm';
  if(receipt&&connected&&stop?.estado==='RECUPERADA'&&stop?.origen==='TERMINAL_06'&&
     stop?.solicitada_h===receipt.tiempo_simulado_h){
   receipt=null;phase='idle';message='';tone='';
   request.disabled=!ready||!!t?.busy;
  }
  if(phase==='uncertain'&&connected&&stop?.origen==='TERMINAL_06'&&
     ['PENDIENTE','ACTIVA','REPOSO','RECUPERACION'].includes(stop.estado)){
   phase='done';message='ORDEN VERIFICADA EN D1 · '+stopLabels[stop.estado];tone='ok';
  }
  if(phase==='uncertain'&&connected&&t.data!==readAtSend&&ready){
   phase='idle';message='LECTURA ACTUALIZADA · NO CONSTA UNA NUEVA ORDEN. Puedes volver a solicitarla.';tone='pending';
   request.disabled=!!t.busy;
  }
  msg.textContent=message;
  msg.className=tone;
 }
 function render(){
  const c=canvas();if(!visible||!c||c.hidden){renderControl(false);return;}
  const ps=pages();if(active>=ps.length)active=0;
  renderControl(mode==='page'&&ps[active]===control);
  const ctx=c.getContext('2d');if(!ctx)return;
  ctx.clearRect(0,0,c.width,c.height);ctx.save();
  function text(s,x,y,size=17,align='left',color=C.text){
   ctx.font=size+'px monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);
  }
  function line(y){ctx.strokeStyle=C.wire;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(24,y);ctx.lineTo(936,y);ctx.stroke();}
  text('TERMINAL 06 // '+(mode==='menu'?'ÍNDICE':mode==='help'?'AYUDA':ps[active].title),24,36,20);
  line(52);
  text(docente()?'CONTROL DEL REACTOR · BANCO DOCENTE':'CONTROL DEL REACTOR · SOLO LECTURA',24,76,15,'left',C.dim);
  text(status(),936,76,15,'right',C.dim);
  if(mode==='menu'){
   ps.forEach((p,i)=>text((i===active?'› ':'  ')+String(i+1).padStart(2,'0')+' · '+p.title,48,136+i*48,22));
   text('FLECHAS: SELECCIONAR · ÍNDICE: ABRIR',48,198+ps.length*48,17,'left',C.dim);
  }else if(mode==='help'){
   const lines=[
    'FLECHAS: cambiar pantalla disponible',
    'ÍNDICE: mostrar o cerrar la lista de pantallas',
    'AYUDA: mostrar u ocultar estas instrucciones',
    docente()?'IDENTIFICADOR DE NAVE: conectar / actualizar':'IDENTIFICADOR: modelo físico aún no validado en esta nave',
    'VOLVER: regresar al armario 06',
    'La consulta de datos no modifica el estado de simulación.',
    ...(docente()?['PARADA: requiere confirmación explícita en pantalla.']:[])
   ];
   lines.forEach((s,i)=>text(s,40,130+i*48,18));
  }else if(ps[active].draw)ps[active].draw(ctx);
  const width=Math.min(150,912/ps.length);
  ps.forEach((p,i)=>{
   const x=24+i*width;
   if(i===active){ctx.fillStyle=C.text;ctx.fillRect(x,610,width-2,26);}
   text(p.name,x+(width-2)/2,628,15,'center',i===active?C.bg:C.text);
  });
  text(String(active+1).padStart(2,'0')+' / '+String(ps.length).padStart(2,'0'),936,628,15,'right',C.dim);
  ctx.restore();
 }
 el('reactorRequestStop').addEventListener('click',()=>{
  if(!visible||mode!=='page'||pages()[active]!==control||!current().ready||current().t?.busy||phase!=='idle')return;
  phase='confirm';message='CONFIRMACIÓN REQUERIDA · TODAVÍA NO SE HA ENVIADO LA ORDEN';tone='pending';render();
  el('reactorConfirmStop').focus();
 });
 el('reactorCancelStop').addEventListener('click',()=>{
  if(phase!=='confirm')return;
  phase='idle';message='Operación cancelada. No se ha escrito en D1.';tone='';render();
 });
 el('reactorConfirmStop').addEventListener('click',async()=>{
  if(!visible||mode!=='page'||pages()[active]!==control||phase!=='confirm'||!current().ready||current().t?.busy)return;
  readAtSend=current().t.data;phase='sending';message='ENVIANDO ORDEN AL SERVIDOR…';tone='pending';render();
  try{
   receipt=await window.AresTelemetria.solicitarParada();
   phase='done';message='ORDEN DE PARADA CONFIRMADA · REGISTRADA EN D1';tone='ok';
  }catch(err){
   if(err.status){phase='idle';message='ORDEN RECHAZADA · '+err.message;tone='error';}
   else{phase='uncertain';message='ESTADO DE LA ORDEN NO CONFIRMADO · '+err.message;tone='error';}
  }finally{render();}
 });
 function resetConfirmation(){
  if(phase==='confirm'){phase='idle';message='';tone='';}
 }
 function show(on){visible=on;active=0;mode='page';resetConfirmation();const c=canvas();if(c)c.hidden=!on;render();}
 function action(a){
  if(!visible)return;
  if(a==='connect'){
   if(docente())window.AresTerminal.action('connect');
   else mode='help';
  }else if(a==='prev'||a==='next'){
   const ps=pages();active=(active+(a==='next'?1:ps.length-1))%ps.length;
   if(mode==='help')mode='page';resetConfirmation();
  }else if(a==='menu'){mode=mode==='menu'?'page':'menu';resetConfirmation();}
  else if(a==='help'){mode=mode==='help'?'page':'help';resetConfirmation();}
  render();
 }
 return {show,render,action};
})();
