/* Terminal 05: inventario funcional; sin telemetría ni maniobras. */
(function(){
'use strict';
function draw(ctx){
 ctx.save();
 const ink='#a2e8ad',dim='#78b987',wire='#70b77d',bg='#06100a';
 function text(s,x,y,size=16,align='left',color=ink){ctx.font=size+'px monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);}
 function group(x,y,title,rows){
  const w=444,h=34+rows.length*25;
  ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);ctx.strokeStyle=wire;ctx.lineWidth=1.2;ctx.strokeRect(x,y,w,h);
  text(title,x+12,y+22,16,'left',dim);ctx.beginPath();ctx.moveTo(x,y+30);ctx.lineTo(x+w,y+30);ctx.stroke();
  rows.forEach(([id,name,p],i)=>{const yy=y+49+i*25;text(id,x+12,yy,16);text(name,x+62,yy,16);text('P'+p,x+w-12,yy,16,'right',dim);});
  return y+h+10;
 }
 let y=111;
 y=group(24,y,'01 / SOPORTE VITAL Y HABITABILIDAD',[
 ['C01','Generación O₂',1],['C02','Eliminación CO₂',1],['C03','Ventilación',1],['C04','Control atmosférico',1],['C05','Reciclaje de agua',3],['C06','Higiene',3],['C07','Cocina',3]]);
 y=group(24,y,'02 / REACTOR Y GESTIÓN TÉRMICA',[['C08','Refrigeración reactor',1],['C09','Circulación térmica',1]]);
 y=group(24,y,'03 / PROPULSIÓN Y CRIOGENIA',[['C10','Criogenia propelentes',2],['C11','Control propulsión',2]]);
 y=group(24,y,'04 / MANTENIMIENTO',[['C12','Mantenimiento',4]]);
 y=111;
 y=group(492,y,'05 / INFORMÁTICA Y NAVEGACIÓN',[['C13','MAIA e informática',1],['C14','Navegación',2],['C15','Comunicaciones',2]]);
 y=group(492,y,'06 / SERVICIOS AUXILIARES',[['C16','Iluminación',3],['C17','Seguridad',2],['C18','Bodegas',3]]);
 y=group(492,y,'07 / LABORATORIOS',[['C19','Laboratorio físico-químico',4],['C20','Laboratorio biológico',4]]);
 y=group(492,y,'08 / HIBERNACIÓN',[['C21','Cápsulas (3)',1]]);
 text('P1–P4: PRIORIDAD ASIGNADA',504,558,15,'left',dim);
 ctx.strokeStyle=dim;ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(24,582);ctx.lineTo(936,582);ctx.stroke();
 text('INVENTARIO FUNCIONAL · 21 CONSUMIDORES · SIN ESTADOS OPERATIVOS',24,600,14,'left',dim);
 ctx.restore();
}
window.AresCargas={draw};
})();
