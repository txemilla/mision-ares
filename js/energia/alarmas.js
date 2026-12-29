/* ARES · Protocolo de alarmas. Presentación solamente. Reconocimiento local
 * por condición activa y nave, sin consultar ni escribir en el Worker/D1. */
window.AresAlarmas=(()=>{
 'use strict';
 const slot=document.getElementById('energyAlert'),button=document.getElementById('energyAlertButton');
 let ship=null,ack=new Set(),shown=null,active=[];
 const key=a=>a.id+'@'+(Number.isFinite(a.desde_h)?a.desde_h:'ACTIVA');
 function reset(){ship=null;ack.clear();shown=null;active=[];if(slot)slot.hidden=true;}
 function render(){
  if(!slot||!button)return;
  const t=window.AresTelemetria,d=t?.data,id=d?.nave?.id;
  if(!t?.authorized||t.status!=='LECTURA REMOTA'||!id||(typeof selectedShip==='string'&&id!==selectedShip)){
   reset();return;
  }
  if(ship!==id){reset();ship=id;}
  active=(Array.isArray(d.energia?.alarmas)?d.energia.alarmas:[]).filter(a=>
   typeof a?.id==='string'&&typeof a.texto==='string'&&['CRITICA','AVISO'].includes(a.nivel));
  const keys=new Set(active.map(key));for(const k of ack)if(!keys.has(k))ack.delete(k);
  const critical=active.filter(a=>a.nivel==='CRITICA');
  shown=critical.find(a=>!ack.has(key(a)))??critical[0]??active[0]??null;
  if(!shown){slot.hidden=true;return;}
  const canAck=shown.nivel==='CRITICA'&&!ack.has(key(shown));
  const text=shown.texto+(canAck?' · RECONOCER':shown.nivel==='CRITICA'?' · RECONOCIDA':'')+
    (active.length>1?' +'+(active.length-1):'');
  // No reiniciar la animación en cada lectura.
  if(button.textContent!==text)button.textContent=text;
  button.classList.toggle('is-critical',canAck);
  button.setAttribute('aria-disabled',String(!canAck));button.tabIndex=canAck?0:-1;
  button.title=active.map(a=>a.texto+(a.nivel==='CRITICA'&&ack.has(key(a))?' (reconocida)':'')).join(' · ');
  button.setAttribute('aria-label',text+'. '+button.title);
  slot.hidden=false;
 }
 button?.addEventListener('click',()=>{
  if(shown?.nivel!=='CRITICA'||ack.has(key(shown)))return;
  ack.add(key(shown));render();
 });
 return {render,reset};
})();
