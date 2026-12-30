/* ARES 05: supervisión de redes; solo lectura. */
(function(){'use strict';
function draw(ctx,mark=()=>{}){
 const t=window.AresTelemetria,d=t?.data,ship=typeof selectedShip==='string'?selectedShip:d?.nave?.id;
 const online=Boolean(t?.authorized&&t.status==='LECTURA REMOTA'&&d?.nave?.id===ship);
 const b=online&&d.balance?.fisica?.estado!=='BLOQUEADO'?d.balance:null;
 const s=b?.state??(b?d?.energia?.estado:null),p=online?d.parametros:null;
 const fmt=v=>Number.isFinite(v)?v.toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1}):'—';
 const kw=v=>fmt(v)+' kW'; const C={text:'#a2e8ad',dim:'#78b987',wire:'#70b77d',bg:'#06100a'};
 ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
 function txt(v,x,y,z=15,a='center',c=C.text){ctx.font=z+'px monospace';ctx.textAlign=a;ctx.fillStyle=c;ctx.fillText(v,x,y);}
 function line(pts,dash=[]){ctx.save();ctx.strokeStyle=C.wire;ctx.lineWidth=1.5;ctx.setLineDash(dash);ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();}
 function arrow(x,y,dir=1,value=null){line([[x-dir*8,y-5],[x,y],[x-dir*8,y+5]]);mark(x,y,dir,0,value);}
 function box(x,y,w,h,dash=[]){ctx.save();ctx.fillStyle=C.bg;ctx.fillRect(x,y,w,h);ctx.strokeStyle=C.wire;ctx.lineWidth=1.4;ctx.setLineDash(dash);ctx.strokeRect(x,y,w,h);ctx.restore();}
 txt('FUENTES',121,121);txt('ACOPLAMIENTO',360,121);txt('BARRAS DE RED',607,121);txt('CONMUTACIÓN',850,121);
 const ensayo=b?.fisica?.transicion_energetica?.ensayo_disponibilidad;
 const sources=[[ensayo?'APORTE VIRTUAL':'ALTERNADOR',kw(b?.gen),ensayo?'Ensayo docente':'Conversión RN / BR / ORC',ensayo?'SIN MODELO DE GIRO':'400 V CA · 3~ · 50 Hz'],['BATERÍAS',Number.isFinite(b?.charge)&&Number.isFinite(b?.discharge)?(b.discharge>0?'Desc. '+kw(b.discharge):b.charge>0?'Carga '+kw(b.charge):'Reposo · 0,0 kW'):'— kW',Number.isFinite(p?.BAT_NUM)&&Number.isFinite(p?.BAT_CAPACIDAD)?p.BAT_NUM+' × '+p.BAT_CAPACIDAD+' kWh':'N/D','Corriente continua'],['PILAS PEM',kw(b?.fuel),'2 × 10 kW','Respaldo prolongado']];
 sources.forEach((v,i)=>{const y=145+i*130;box(28,y,186,100);txt(v[0],121,y+22,16);txt(v[1],121,y+46,19);txt(v[2],121,y+69,13);txt(v[3],121,y+87,12,'center',C.dim);line([[214,y+50],[280,y+50]]);arrow(280,y+50,1,i===0?b?.gen:i===1?b?.discharge:b?.fuel);if(i===1)arrow(214,y+50,-1,b?.charge);txt(i===0?'CA':'CC',247,y+39,12);});
 box(280,145,160,360,[5,4]);['GESTIÓN','DE FUENTES','','CONVERSIÓN','Y PROTECCIÓN','','Topología','por definir'].forEach((v,i)=>txt(v,360,245+i*22,i<5?16:13));
 box(765,145,170,360,[5,4]);txt('RUTAS A / B',850,205,16);txt('ALTERNATIVAS',850,225,15);txt('Una red efectiva',850,280,13);txt('por consumidor',850,298,13);line([[780,358],[920,358]]);txt('RUTA E',850,408,16);txt('Solo cargas',850,431,13);txt('de emergencia',850,449,13);
 ['A','B','E'].forEach((k,i)=>{const y=195+i*130,cap=p?.['RED_'+k+'_MAX']??(k==='E'?25:60),v=b?.network?.[k],pct=Number.isFinite(v)&&cap>0?fmt(v/cap*100)+' %':'— %';const trip=s?.tripped?.[k],net=s?.net?.[k];const status=trip===true?'DISPARADA':net===false?'NO DISPONIBLE':net===true?(k==='E'?'DISPONIBLE':trip===false?'DISPONIBLE':'DISP. / P: —'):'SIN DATOS';
 line([[440,y],[765,y]],Number.isFinite(v)&&v>1e-6?[]:(k==='E'||trip===true||net===false)?[6,4]:[]);arrow(765,y,1,v);box(460,y-12,24,24);txt(trip===true?'!':'P',472,y+5,15);txt('RED '+k,505,y-35,17,'left');txt(kw(v)+' / '+cap+' kW',505,y-13,17,'left');txt(pct+' · '+status,505,y+22,13,'left');txt(k==='E'?'Tensión por definir':'400 V CA · 3~ · 50 Hz',505,y+42,12,'left',C.dim);});
 line([[850,505],[850,523]]);line([[845,516],[850,523],[855,516]]);mark(850,522,0,1,b?.served);box(765,523,170,45);txt(b?.profile==='R'?'CARGAS C01–C22':'CARGAS C01–C21',850,542,14);txt(b?.profile==='R'?'21 + carga virtual':'21 consumidores',850,559,12);
 txt('P: protección · !: disparada',28,539,13,'left');txt('A/B redundantes · E emergencia',28,560,13,'left',C.dim);line([[24,580],[936,580]]);txt('ESQUEMA FUNCIONAL · POTENCIA SUMINISTRADA / CAPACIDAD NOMINAL',24,599,13,'left',C.dim);ctx.restore();
}
window.AresRedes={draw};})();
