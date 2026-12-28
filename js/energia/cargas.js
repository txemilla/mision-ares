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
 function group(x,y,title,rows){
  const w=444,h=44+rows.length*23;
  ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);ctx.strokeStyle=wire;ctx.lineWidth=1.2;ctx.strokeRect(x,y,w,h);
  text(title,x+8,y+16,14,'left',dim);ctx.beginPath();ctx.moveTo(x,y+21);ctx.lineTo(x+w,y+21);ctx.stroke();
  text('P',x+253,y+36,12,'center',dim);text('DEM',x+292,y+36,12,'center',dim);text('SUM',x+342,y+36,12,'center',dim);text('R',x+380,y+36,12,'center',dim);text('EST',x+418,y+36,12,'center',dim);
  rows.forEach(([id,name,p],i)=>{const yy=y+56+i*23,r=telemetry.get(id.slice(1));const valid=Number.isFinite(r?.requested)&&Number.isFinite(r?.served);const status=!valid?'—':r.requested===0?'OFF':r.served+1e-6>=r.requested?'OK':'DEF';text(id,x+8,yy,13);text(name,x+42,yy,13);text('P'+p,x+253,yy,13,'center',dim);text(fmt(r?.requested),x+292,yy,13,'center');text(fmt(r?.served),x+342,yy,13,'center');text(['A','B','E'].includes(r?.route)?r.route:'—',x+380,yy,13,'center');text(status,x+418,yy,13,'center');});
  return y+h+5;
 }
 let y=100;
 y=group(24,y,'01 / SOPORTE VITAL Y HABITABILIDAD',[
 ['C01','Generación O₂',1],['C02','Eliminación CO₂',1],['C03','Ventilación',1],['C04','Control atmosférico',1],['C05','Reciclaje de agua',3],['C06','Higiene',3],['C07','Cocina',3]]);
 y=group(24,y,'02 / REACTOR Y GESTIÓN TÉRMICA',[['C08','Refrigeración reactor',1],['C09','Circulación térmica',1]]);
 y=group(24,y,'03 / PROPULSIÓN Y CRIOGENIA',[['C10','Criogenia propelentes',2],['C11','Control propulsión',2]]);
 y=group(24,y,'04 / MANTENIMIENTO',[['C12','Mantenimiento',4]]);
 y=100;
 y=group(492,y,'05 / INFORMÁTICA Y NAVEGACIÓN',[['C13','MAIA e informática',1],['C14','Navegación',2],['C15','Comunicaciones',2]]);
 y=group(492,y,'06 / SERVICIOS AUXILIARES',[['C16','Iluminación',3],['C17','Seguridad',2],['C18','Bodegas',3]]);
 y=group(492,y,'07 / LABORATORIOS',[['C19','Lab. físico-químico',4],['C20','Lab. biológico',4]]);
 y=group(492,y,'08 / HIBERNACIÓN',[['C21','Cápsulas (3)',1]]);
 text('DEM / SUM: kW · R: RED',504,530,13,'left',dim);
 text('OK: suministro · OFF: sin demanda · DEF: déficit',504,550,12,'left',dim);
 ctx.strokeStyle=dim;ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(24,582);ctx.lineTo(936,582);ctx.stroke();
 text('DEMANDA '+fmt(b?.demand)+' kW   /   SUMINISTRO '+fmt(b?.served)+' kW   /   DÉFICIT '+fmt(b?.deficit)+' kW',24,600,16,'left',ink);
 ctx.restore();
}
window.AresCargas={draw};
})();
