/* Terminal 05: esquema funcional PEM, sin maniobras ni telemetría. */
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

 const ink='#a2e8ad',dim='#78b987',wire='#70b77d',bg='#06100a';
 function text(s,x,y,size=17,align='center',color=ink){ctx.font=size+'px monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);}
 function line(p,d=[]){ctx.save();ctx.strokeStyle=wire;ctx.lineWidth=1.6;ctx.setLineDash(d);ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();}
 function box(x,y,w,h,d=[]){ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);ctx.save();ctx.strokeStyle=wire;ctx.lineWidth=1.3;ctx.setLineDash(d);ctx.strokeRect(x,y,w,h);ctx.restore();}
 function arrow(x,y){line([[x-8,y-5],[x,y],[x-8,y+5]]);}
 function tank(y,name,mass){box(34,y,170,100);text(name,119,y+30,20);text(mass,119,y+57,19);text('CAP. '+fmt(name==='H₂'?p?.PEM_H2_RESERVA:p?.PEM_O2_RESERVA,'kg'),119,y+82,13,'center',dim);}
 tank(142,'H₂',fmt(s?.h2,'kg'));tank(320,'O₂',fmt(s?.o2,'kg'));
 line([[204,192],[258,192]]);arrow(254,192);mark(254,192,1,0,rate);line([[204,370],[258,370]],[6,4]);arrow(254,370);mark(254,370,1,0,rate);
 box(258,142,152,278,[6,4]);text('REGULACIÓN',334,251,17);text('DE REACTIVOS',334,274,16);text('H₂ '+fmt(rate,'kg/h'),334,303,13);text('O₂ '+fmt(Number.isFinite(rate)?8*rate:null,'kg/h'),334,324,13);
 for(const [y,n] of [[142,'01'],[320,'02']]){box(480,y,172,100);text('PEM-'+n,566,y+29,20);text('Máx. '+fmt(p?.PEM_PE_MAX),566,y+54,16);text('P individual N/D',566,y+80,13,'center',dim);line([[410,y+35],[480,y+35]]);arrow(476,y+35);line([[410,y+65],[480,y+65]],[6,4]);arrow(476,y+65);line([[652,y+22],[700,y+22]]);line([[652,y+50],[720,y+50]],[2,4]);line([[652,y+78],[740,y+78]],[8,4,2,4]);}
 // Separate functional output collectors; crossing lines are not junctions.
 line([[700,164],[700,342]]);line([[700,164],[775,164]]);arrow(771,164);mark(771,164,1,0,b?.fuel);
 line([[720,192],[720,370]],[2,4]);line([[720,281],[775,281]],[2,4]);arrow(771,281);mark(771,281,1,0,rate);
 line([[740,220],[740,398]],[8,4,2,4]);line([[740,398],[775,398]],[8,4,2,4]);arrow(771,398);mark(771,398,1,0,heat);
 for(const [y,a,value] of [[130,'ELECTRICIDAD',fmt(b?.fuel)],[247,'AGUA',fmt(Number.isFinite(rate)?9*rate:null,'kg/h')],[364,'CALOR PCI',fmt(heat)]]){box(775,y,161,68);text(a,855,y+26,16);text(value,855,y+48,12,'center',dim);}
 line([[24,457],[936,457]]);text('2H₂ + O₂ → 2H₂O',24,489,22,'left');text('PCI H₂: '+fmt(p?.H2_PCI,'kWh/kg'),936,489,17,'right');
 for(const [x,y,d,s] of [[24,525,[],'H₂ / electricidad (según tramo)'],[480,525,[6,4],'O₂'],[24,550,[2,4],'Agua'],[480,550,[8,4,2,4],'Calor']]){line([[x,y],[x+42,y]],d);text(s,x+54,y+5,14,'left',dim);}
 line([[24,582],[936,582]]);text('MÓDULOS HABILITADOS: '+(s?.cells??'N/D')+' · DISP. '+(b?.disponibilidad?.ventana_s??'—')+' s: '+fmt(b?.disponibilidad?.pem_kw)+' · H₂O: '+fmt(s?.water,'kg'),24,600,14,'left',dim);
 ctx.restore();
}
window.AresPEM={draw};
})();
