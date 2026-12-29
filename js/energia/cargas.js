/* Terminal 05: supervisión de cargas, solo lectura. */
(function(){
'use strict';
function draw(ctx){
 const t=window.AresTelemetria,d=t?.data,ship=typeof selectedShip==='string'?selectedShip:d?.nave?.id;
 const b=t?.authorized&&t.status==='LECTURA REMOTA'&&d?.nave?.id===ship&&d.balance?.fisica?.estado!=='BLOQUEADO'?d.balance:null;
 const telemetry=new Map((Array.isArray(b?.rows)?b.rows:[]).map(r=>[String(r.id).replace(/^C/i,'').padStart(2,'0'),r]));
 const fmt=v=>Number.isFinite(v)?v.toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1}):'—';
 ctx.save();
 const ink='#a2e8ad',dim='#78b987',wire='#70b77d',bg='#06100a';
 function text(s,x,y,size=16,align='left',color=ink){ctx.font=size+'px monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);}
 const page=window.AresNavegacion?.page||0, internal=!!window.AresNavegacion?.internal;
 const inventory=[['C01','Generación O₂',1],['C02','Eliminación CO₂',1],['C03','Ventilación',1],['C04','Control atmosférico',1],['C05','Reciclaje de agua',3],['C06','Higiene',3],['C07','Cocina',3],['C08','Refrigeración reactor',1],['C09','Circulación térmica',1],['C10','Criogenia propelentes',2],['C11','Control propulsión',2],['C12','Mantenimiento',4],['C13','MAIA e informática',1],['C14','Navegación',2],['C15','Comunicaciones',2],['C16','Iluminación',3],['C17','Seguridad',2],['C18','Bodegas',3],['C19','Lab. físico-químico',4],['C20','Lab. biológico',4],['C21','Cápsulas (3)',1]];
 if(b?.profile==='R')inventory.push(['C22','Gravedad e instrumentación*',1]);
 const groups=page===0?[[0,7,'01 / SOPORTE VITAL Y HABITABILIDAD'],[7,9,'02 / REACTOR Y GESTIÓN TÉRMICA'],[9,11,'03 / PROPULSIÓN Y CRIOGENIA'],[11,12,'04 / MANTENIMIENTO']]:[[12,15,'05 / INFORMÁTICA Y NAVEGACIÓN'],[15,18,'06 / SERVICIOS AUXILIARES'],[18,20,'07 / LABORATORIOS'],[20,21,'08 / HIBERNACIÓN'],...(b?.profile==='R'?[[21,22,'09 / CARGA VIRTUAL DE RECUPERACIÓN']]:[])];
 text('PÁGINA '+(page+1)+'/2 · '+(b?.profile==='R'?'RECUPERACIÓN VIRTUAL':internal?'NAVEGACIÓN INTERNA':'PULSA ▤ PARA ENTRAR'),24,112,17,'left',ink);
 const cols=[450,572,714,822,891];
 ['PRIORIDAD','DEMANDA (kW)','SUMINISTRO (kW)','RED','ESTADO'].forEach((a,i)=>text(a,cols[i],139,15,'center',dim));
 let y=150;
 for(const [a,z,title] of groups){
  ctx.fillStyle=bg;ctx.fillRect(24,y,912,23+(z-a)*25);ctx.strokeStyle=wire;ctx.lineWidth=1;ctx.strokeRect(24,y,912,23+(z-a)*25);
  text(title,34,y+17,16,'left',dim);y+=23;
  for(const [id,name,p] of inventory.slice(a,z)){
   const r=telemetry.get(id.slice(1)),valid=Number.isFinite(r?.requested)&&Number.isFinite(r?.served),status=!valid?'—':r.requested===0?'OFF':r.served+1e-6>=r.requested?'OK':'DEF';
   text(id,35,y+19,18);text(name,112,y+19,18);['P'+p,fmt(r?.requested),fmt(r?.served),['A','B','E'].includes(r?.route)?r.route:'—',status].forEach((a,i)=>text(a,cols[i],y+19,18,'center'));y+=25;
  }y+=4;
 }
 text((b?.profile==='R'?'* C22: presupuesto provisional · C04: control atmosférico · ':'OK: suministro · OFF: sin demanda · DEF: déficit · ')+'Ventana '+(b?.disponibilidad?.ventana_s??'N/D')+' s',24,574,15,'left',dim);
 ctx.strokeStyle=dim;ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(24,582);ctx.lineTo(936,582);ctx.stroke();
 text('DEMANDA '+fmt(b?.demand)+' kW   /   SUMINISTRO '+fmt(b?.served)+' kW   /   DÉFICIT '+fmt(b?.deficit)+' kW',24,600,16,'left',ink);
 ctx.restore();
}
window.AresCargas={draw};
})();
