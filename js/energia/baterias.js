/* Terminal 05: esquema funcional de almacenamiento; sin telemetría ni maniobras. */
(function(){
'use strict';
function draw(ctx){
 const t=window.AresTelemetria,d=t?.data,ship=typeof selectedShip==='string'?selectedShip:d?.nave?.id;
 const b=t?.authorized&&t.status==='LECTURA REMOTA'&&d?.nave?.id===ship&&d.balance?.fisica?.estado!=='BLOQUEADO'?d.balance:null;
 const state=b?d?.energia?.estado??b.state:null;
 const banks=state?.banks;
 const p=d?.parametros,cap=Number(p?.BAT_CAPACIDAD),reserve=Number(p?.BAT_SOC_MIN);
 const valid=v=>Number.isFinite(v)&&v>=0&&Number.isFinite(cap)&&v<=cap+0.00001;
 const fmt=v=>Number.isFinite(v)?v.toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1}):'—';
 const total=valid(banks?.[0])&&valid(banks?.[1])?banks[0]+banks[1]:null;
 const flow=Number.isFinite(b?.charge)&&Number.isFinite(b?.discharge)?(b.discharge>0?'DESCARGA '+fmt(b.discharge)+' kW':b.charge>0?'CARGA '+fmt(b.charge)+' kW':'SIN ENTREGA · 0,0 kW'):'SIN DATOS';
 ctx.save();
 const ink='#a2e8ad',dim='#78b987',wire='#70b77d',bg='#06100a';
 function text(s,x,y,size=17,align='center',color=ink){ctx.font=size+'px monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);}
 function line(points,dash=[]){ctx.save();ctx.strokeStyle=wire;ctx.lineWidth=1.6;ctx.setLineDash(dash);ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();}
 function box(x,y,w,h,dash=[]){ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);ctx.save();ctx.strokeStyle=wire;ctx.lineWidth=1.3;ctx.setLineDash(dash);ctx.strokeRect(x,y,w,h);ctx.restore();}
 function arrow(x,y,dir){line([[x-dir*8,y-5],[x,y],[x-dir*8,y+5]]);}
 function bank(y,n){
 const v=banks?.[Number(n)-1],ok=valid(v),pct=ok?v/cap*100:null;
 box(34,y,278,142);text('BANCO '+n+' · Li-ion',173,y+23,17);
 text(fmt(ok?v:null)+' / '+fmt(cap)+' kWh',173,y+47,19);
 box(105,y+58,136,35);line([[241,y+68],[248,y+68],[248,y+83],[241,y+83]]);
 if(ok){ctx.fillStyle='#38784a';ctx.fillRect(108,y+61,130*Math.min(1,v/cap),29);}
 if(Number.isFinite(reserve)){const x=108+130*reserve;line([[x,y+58],[x,y+93]],[3,3]);}text(ok?fmt(pct)+' %':'— %',173,y+82,17);
 text('RESERVA ESTRATÉGICA '+fmt(reserve*100)+' %',173,y+123,14,'center',dim);
 }
 bank(135,'01');bank(327,'02');
 // Independent functional paths, not a physical wiring specification.
 for(const y of [206,398]){line([[312,y],[400,y]]);arrow(393,y,1);arrow(319,y,-1);text('CC',356,y-12,15,'center',dim);}
 box(400,135,222,334,[6,4]);text('GESTIÓN',511,208,20);text('DE BATERÍAS',511,234,20);line([[424,251],[598,251]]);text(flow,511,280,16);text('PROTECCIÓN',511,309,16);text('CONVERSIÓN',511,338,16);text('Topología',511,411,15,'center',dim);text('por definir',511,432,15,'center',dim);
 line([[622,255],[716,255]]);arrow(629,255,-1);text('CARGA',669,239,15);line([[622,350],[716,350]]);arrow(709,350,1);text('DESCARGA',669,334,15);
 box(716,202,220,202,[6,4]);text('DISTRIBUCIÓN',826,264,19);text('A / B / E',826,290,20);text('Acoplamiento',826,339,15,'center',dim);text('funcional',826,360,15,'center',dim);
 line([[24,493],[936,493]]);text('ENERGÍA ALMACENADA',24,518,15,'left',dim);text(fmt(total)+' / '+fmt(cap*2)+' kWh',24,546,21,'left');text('LÍMITE CARGA / DESCARGA',345,518,15,'left',dim);text('30 / 60 kW',345,546,23,'left');text('RENDIMIENTO C / D',716,518,15,'left',dim);text('95 / 95 %',716,546,23,'left');
 const usable=b?.disponibilidad?.baterias_utilizables_kWh;
 const usableText=Number.isFinite(usable)?(usable<.1?fmt(usable*1000)+' Wh':fmt(usable)+' kWh'):'N/D';
 const available=Number.isFinite(b?.disponibilidad?.baterias_kw)?fmt(b.disponibilidad.baterias_kw)+' kW':'N/D';
 line([[24,582],[936,582]]);text('UTILIZABLE: '+usableText+' · DISP. '+(b?.disponibilidad?.ventana_s??'—')+' s: '+available+(b?.disponibilidad?.reserva_estrategica_autorizada?' · RESERVA AUTORIZADA':' · RESERVA '+fmt(reserve*100)+' %'),24,600,14,'left',dim);
 ctx.restore();
}
window.AresBaterias={draw};
})();
