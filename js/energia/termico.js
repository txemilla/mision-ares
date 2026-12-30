/* Terminal 05: esquema térmico funcional. Sin telemetría ni maniobras. */
(function(){
'use strict';
function draw(ctx,mark=()=>{}){
 ctx.save();
 const t=window.AresTelemetria,d=t?.data,ship=typeof selectedShip==='string'?selectedShip:d?.nave?.id;
 const b=t?.authorized&&t.status==='LECTURA REMOTA'&&d?.nave?.id===ship&&d.balance?.fisica?.estado!=='BLOQUEADO'?d.balance:null;
 const p=b?d.parametros:null,s=b?d.energia?.estado:null;
 const fmt=(v,u='kW')=>Number.isFinite(v)?v.toLocaleString('es-ES',{maximumFractionDigits:2})+' '+u:'N/D';
 const rate=Number.isFinite(b?.fuel)&&p?.PEM_ETA>0&&p?.H2_PCI>0?b.fuel/(p.PEM_ETA*p.H2_PCI):null;
 const heat=Number.isFinite(rate)?rate*p.H2_PCI-b.fuel:null;
 const f=b?.fisica,r=f?.RN300;
 const ensayo=f?.transicion_energetica?.ensayo_disponibilidad;
 const residual=ensayo?ensayo.rechazo_termico_kw:f?.BR90?.residual_kw??b?.waste;

 const ink='#a2e8ad',dim='#78b987',wire='#70b77d',bg='#06100a';
 function text(s,x,y,size=17,align='center',color=ink){ctx.font=size+'px monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);}
 function line(p,d=[]){ctx.save();ctx.strokeStyle=wire;ctx.lineWidth=1.6;ctx.setLineDash(d);ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();}
 function box(x,y,w,h,d=[]){ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);ctx.save();ctx.strokeStyle=wire;ctx.lineWidth=1.3;ctx.setLineDash(d);ctx.strokeRect(x,y,w,h);ctx.restore();}
 function arrow(x,y,dx=1,dy=0){line([[x-8*dx+5*dy,y-8*dy-5*dx],[x,y],[x-8*dx-5*dy,y-8*dy+5*dx]]);}
 function block(x,y,w,h,a,b){box(x,y,w,h);text(a,x+w/2,y+30,17);text(b,x+w/2,y+53,14,'center',dim);}
 text('FUENTES TÉRMICAS',119,122,15,'center',dim);text('GESTIÓN TÉRMICA',402,122,15,'center',dim);text('DESTINOS',768,122,15,'center',dim);
 block(24,145,190,75,ensayo?'CONVERSIÓN VIRTUAL':'REACTOR / BRAYTON',fmt(residual));
 block(24,259,190,75,'PILAS PEM',fmt(heat));
 block(24,405,190,75,'EQUIPOS Y NAVE','Disipación N/D');
 box(290,145,224,189,[6,4]);text('T1 / EXTRACCIÓN',402,185,17);text('Interfaz térmica',402,211,15,'center',dim);line([[310,239],[494,239]],[3,4]);text('Auxiliar '+fmt(r?.extraccion_auxiliar_kw),402,268,15);text('Evac. virtual '+fmt(r?.evacuado_kw),402,296,15);
 line([[214,182],[290,182]]);arrow(286,182);mark(286,182,1,0,residual);line([[214,296],[290,296]]);arrow(286,296);mark(286,296,1,0,heat);
 box(620,145,316,189);text('T2 / RECUPERACIÓN',778,169,17);text('Útil '+fmt(b?.recovered)+' / máx. '+fmt(p?.COGENERACION_MAX),778,193,14);line([[635,205],[921,205]]);
 for(const [i,s] of ['Habitáculos · Agua sanitaria','Tratamiento de agua','Laboratorio biológico','Laboratorio físico-químico','Cocina'].entries())text(s,635,227+i*21,14,'left',dim);
 line([[514,182],[620,182]]);arrow(616,182);mark(616,182,1,0,b?.recovered);text('CALOR ÚTIL',567,170,13);
 box(290,405,224,75,[6,4]);text('T3 / DISIPACIÓN',402,435,17);text('Circuito funcional',402,458,14,'center',dim);
 line([[402,334],[402,405]]);arrow(402,401,0,1);mark(402,401,0,1,r?.rechazo_directo_kw??b?.reactor_info?.rechazo_directo_kw);text('RECHAZO DIRECTO',414,371,13,'left',dim);
 line([[214,442],[290,442]]);arrow(286,442);
 line([[778,334],[778,382],[540,382],[540,421],[514,421]],[6,4]);arrow(518,421,-1,0);text('CALOR TRAS SU USO',660,371,13,'center',dim);
 box(620,405,316,75);text('RADIADORES',778,435,19);text('Rechazo global N/D',778,458,15,'center',dim);line([[514,456],[620,456]]);arrow(616,456);
 line([[24,510],[936,510]]);line([[24,535],[66,535]]);text('Transferencia térmica',78,540,14,'left',dim);line([[490,535],[532,535]],[6,4]);text('Disipación posterior al uso',544,540,14,'left',dim);
 text('E térmica banco: '+fmt(r?.energia_termica_total_MJ,'MJ')+' · ORC neto: '+fmt(f?.ORC10?.electricidad_neta_kw),24,566,14,'left',dim);
 line([[24,582],[936,582]]);text('ESQUEMA FUNCIONAL · RADIADORES Y CIRCUITOS PENDIENTES DE DIMENSIONAR',24,600,13,'left',dim);
 ctx.restore();
}
window.AresTermico={draw};
})();
