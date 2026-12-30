/* ARES · ensayo docente independiente, API v0.4.25. Sin token ni cálculo local. */
(function(){
 'use strict';
 const $=id=>document.getElementById(id);
 const dialog=$('aulaRedDialog'), btn=$('aulaRedOpen');
 let pending=false;
 const fmt=(v,dec=2)=>Number.isFinite(v)?v.toLocaleString('es-ES',{maximumFractionDigits:dec,minimumFractionDigits:dec,useGrouping:false}):'—';
 const read=()=>{const t=window.AresTelemetria;return t?.authorized&&t.data?.nave?.id==='ARES-00'&&t.status==='LECTURA REMOTA'?t.data.energia?.estado?.aula_red:null;};
 function render(){
  if(!dialog.open)return;
  const t=window.AresTelemetria,ready=t?.authorized&&t.status==='LECTURA REMOTA'&&t.data?.nave?.id==='ARES-00';
  const a=read(),valid=a?.version==='AULA-RED-0.1',r=valid?a.ultimo:null,inv=valid?a.inventario:null,red=valid?a.red:null;
  $('aulaRedState').textContent=!ready?'SIN LECTURA VÁLIDA — conecta o actualiza':!valid?'SIN ENSAYO INICIADO':a.estado;
  for(const [id,v,d] of [['Turns',valid?a.turnos:null,0],['Gen',r?.generacion_kw,2],['Demand',r?.demanda_kw,2],['Served',r?.suministro_kw,2],['PEM',r?.pem_kw,2],['Bat',r?.baterias_kw,2],['Deficit',r?.deficit_kw,2],['Index',r?.indice_mecanico,3]])
   $('aulaRed'+id).textContent=fmt(v,d);
  $('aulaRedInventory').textContent=valid?'Inventarios ficticios: H '+fmt(inv?.H)+' FE · M '+fmt(inv?.M)+' FE · C '+fmt(inv?.C)+' FE\nReservas del ensayo: '+(red?.banks||[]).map(x=>fmt(x)+' kWh').join(' / ')+' · H₂ '+fmt(red?.h2,3)+' kg · O₂ '+fmt(red?.o2,3)+' kg':'—';
  $('aulaRedBalance').textContent=r?'Error de balance conjunto: '+(Number.isFinite(r.error_conjunto_kWh)?r.error_conjunto_kWh.toExponential(3)+' kWh':'—'):'—';
  const blocked=!ready||pending||t.busy;
  const count=Number($('aulaRedCount').value),left=valid?240-a.turnos:0;
  $('aulaRedStart').disabled=blocked||(valid&&a.estado!=='CERRADO');
  $('aulaRedAdvance').disabled=blocked||!valid||a.estado!=='ACTIVO'||!Number.isInteger(count)||count<1||count>60||count>left;
  $('aulaRedEnd').disabled=blocked||!valid||a.estado==='CERRADO';
  $('aulaRedRefresh').disabled=!!(pending||t?.busy);
  $('aulaRedClose').disabled=pending;
 }
 async function order(accion){
  if(pending)return;
  const target={iniciar:'Iniciar el escenario con una copia de las reservas actuales de ARES-00',avanzar:'Avanzar únicamente el reloj del ensayo',cerrar:'Finalizar el escenario docente'}[accion];
  if(!window.confirm(target+'?'))return;
  pending=true;$('aulaRedMessage').textContent='Procesando orden docente…';render();
  try{
   const a=await window.AresTelemetria.ordenAula(accion,Number($('aulaRedCount').value));
   $('aulaRedMessage').textContent='Orden confirmada: '+a.estado+' · '+a.turnos+' turnos.';
  }catch(err){$('aulaRedMessage').textContent=err.message+' No se repetirá automáticamente.';}
  finally{pending=false;render();}
 }
 btn.addEventListener('click',()=>{
  if(btn.hidden)return;
  if(!window.AresTelemetria?.authorized){window.AresConsolaReactor.action('connect');return;}
  $('aulaRedMessage').textContent='';dialog.showModal();render();window.AresTelemetria.refresh();
 });
 $('aulaRedCount').addEventListener('input',render);
 $('aulaRedStart').addEventListener('click',()=>order('iniciar'));
 $('aulaRedAdvance').addEventListener('click',()=>order('avanzar'));
 $('aulaRedEnd').addEventListener('click',()=>order('cerrar'));
 $('aulaRedRefresh').addEventListener('click',()=>{
  if(!window.AresTelemetria.authorized){dialog.close();window.AresConsolaReactor.action('connect');}
  else window.AresTelemetria.refresh();
 });
 $('aulaRedClose').addEventListener('click',()=>{if(!pending)dialog.close();});
 dialog.addEventListener('cancel',e=>{if(pending)e.preventDefault();});
 window.AresAulaRed={render};
})();
