/* Terminal 05: esquema funcional de almacenamiento; sin telemetría ni maniobras. */
(function(){
'use strict';
function draw(ctx,mark=()=>{}){
 const t=window.AresTelemetria,d=t?.data,ship=typeof selectedShip==='string'?selectedShip:d?.nave?.id;
 const b=t?.authorized&&t.status==='LECTURA REMOTA'&&d?.nave?.id===ship&&d.balance?.fisica?.estado!=='BLOQUEADO'?d.balance:null;
 const state=b?d?.energia?.estado??b.state:null;
 const banks=state?.banks;
 const p=b?d?.parametros:null,cap=p?.BAT_CAPACIDAD,reserve=p?.BAT_SOC_MIN,etaD=p?.BAT_ETA_DESCARGA,etaC=p?.BAT_ETA_CARGA;
 const reserveOK=Number.isFinite(reserve)&&reserve>=0&&reserve<=1;
 const etaOK=Number.isFinite(etaD)&&etaD>0&&etaD<=1;
 const capOK=Number.isFinite(cap)&&cap>0;
 const numOK=p?.BAT_NUM===2;
 const valid=v=>Number.isFinite(v)&&v>=0&&capOK&&v<=cap+0.00001;
 const fmt=v=>Number.isFinite(v)?v.toLocaleString('es-ES',{minimumFractionDigits:1,maximumFractionDigits:1}):'—';
 const banksOK=numOK&&Array.isArray(banks)&&banks.length===2&&banks.every(valid);
 const total=banksOK?banks[0]+banks[1]:null;
 // Partición por banco: la reserva efectiva puede ser inferior a la nominal.
 // Independiente del permiso temporal de uso de la reserva.
 const floor=reserveOK&&capOK?cap*reserve:null;
 const ordinary= banksOK&&floor!==null&&etaOK?banks.reduce((a,e)=>a+Math.max(0,e-floor),0)*etaD:null;
 const strategic=banksOK&&floor!==null&&etaOK?banks.reduce((a,e)=>a+Math.min(e,floor),0)*etaD:null;
 const strategicMax=numOK&&floor!==null&&etaOK?2*floor*etaD:null;
 const energy=v=>Number.isFinite(v)?(v>0&&v<.1?fmt(v*1000)+' Wh':fmt(v)+' kWh'):'N/D';
 const pct=v=>Number.isFinite(v)&&v>=0&&v<=1?fmt(v*100):'—';
 const pair=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)?fmt(a)+' / '+fmt(b):'— / —';
 const flow=Number.isFinite(b?.charge)&&Number.isFinite(b?.discharge)&&b.charge>=0&&b.discharge>=0&&!(b.charge>0&&b.discharge>0)?(b.discharge>0?'DESCARGA '+fmt(b.discharge)+' kW':b.charge>0?'CARGA '+fmt(b.charge)+' kW':'REPOSO · 0,0 kW'):'SIN DATOS';
 ctx.save();
 const ink='#a2e8ad',dim='#78b987',wire='#70b77d',bg='#06100a';
 function text(s,x,y,size=17,align='center',color=ink){ctx.font=size+'px monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);}
 function line(points,dash=[]){ctx.save();ctx.strokeStyle=wire;ctx.lineWidth=1.6;ctx.setLineDash(dash);ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();}
 function box(x,y,w,h,dash=[]){ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);ctx.save();ctx.strokeStyle=wire;ctx.lineWidth=1.3;ctx.setLineDash(dash);ctx.strokeRect(x,y,w,h);ctx.restore();}
 function arrow(x,y,dir){line([[x-dir*8,y-5],[x,y],[x-dir*8,y+5]]);}
 function bank(y,n){
 const v=banks?.[Number(n)-1],ok=valid(v),socPct=ok?v/cap*100:null;
 box(34,y,278,142);text('BANCO '+n+' · Li-ion',173,y+23,17);
 text(fmt(ok?v:null)+' / '+fmt(cap)+' kWh',173,y+47,19);
 box(105,y+58,136,35);line([[241,y+68],[248,y+68],[248,y+83],[241,y+83]]);
 if(ok){ctx.fillStyle='#38784a';ctx.fillRect(108,y+61,130*Math.min(1,v/cap),29);}
 if(reserveOK){const x=108+130*reserve;line([[x,y+58],[x,y+93]],[3,3]);}text(ok?fmt(socPct)+' %':'— %',173,y+82,17);
 text('RESERVA ESTRATÉGICA '+pct(reserve)+' %',173,y+123,14,'center',dim);
 }
 bank(135,'01');bank(327,'02');
 // Independent functional paths, not a physical wiring specification.
 for(const [i,y] of [206,398].entries()){
   line([[312,y],[400,y]]);arrow(393,y,1);arrow(319,y,-1);text('CC',356,y-12,15,'center',dim);
   // El reparto simétrico v0.4.20 asigna potencia a cada banco elegible.
   // No estimamos su valor individual: solo señalamos dirección si está garantizada.
   const e=banks?.[i],auth=b?.disponibilidad?.reserva_estrategica_autorizada;
   const lower=auth===true?0:auth===false?floor:null;
   if(banksOK&&valid(e)&&Number.isFinite(b?.charge)&&b?.discharge===0&&e<cap-1e-8)
     mark(319,y,-1,0,b.charge);
   if(banksOK&&valid(e)&&Number.isFinite(b?.discharge)&&b?.charge===0&&lower!==null&&e>lower+1e-8)
     mark(393,y,1,0,b.discharge);
 }
 box(400,135,222,334,[6,4]);text('GESTIÓN',511,208,20);text('DE BATERÍAS',511,234,20);line([[424,251],[598,251]]);text(flow,511,280,16);text('PROTECCIÓN',511,309,16);text('CONVERSIÓN',511,338,16);text(b?(b.disponibilidad?.reserva_estrategica_autorizada===true?'RESERVA AUTORIZADA':b.disponibilidad?.reserva_estrategica_autorizada===false?'RESERVA PROTEGIDA':'RESERVA N/D'):'RESERVA N/D',511,375,14,'center',dim);text('Topología',511,411,15,'center',dim);text('por definir',511,432,15,'center',dim);
 line([[622,255],[716,255]]);arrow(629,255,-1);mark(629,255,-1,0,b?.charge);text('CARGA',669,239,15);line([[622,350],[716,350]]);arrow(709,350,1);mark(709,350,1,0,b?.discharge);text('DESCARGA',669,334,15);
 box(716,202,220,202,[6,4]);text('DISTRIBUCIÓN',826,264,19);text('A / B / E',826,290,20);text('Acoplamiento',826,339,15,'center',dim);text('funcional',826,360,15,'center',dim);
 line([[24,493],[936,493]]);
 text('ENERGÍA ALMACENADA',24,516,15,'left',dim);
 text(fmt(total)+' / '+fmt(numOK&&capOK?cap*2:null)+' kWh',24,543,21,'left');
 text('ENERGÍA ÚTIL ORDINARIA',345,516,15,'left',dim);
 text(energy(ordinary),345,543,21,'left');
 text('RESERVA ESTRATÉGICA ÚTIL',660,516,15,'left',dim);
 text(energy(strategic),660,540,21,'left');
 text('Máx. '+energy(strategicMax),660,559,13,'left',dim);
 line([[24,568],[936,568]]);
 text('LÍMITES C / D: '+pair(p?.BAT_PC_MAX,p?.BAT_PD_MAX)+' kW',24,596,14,'left',dim);
 text('REND. C / D: '+pct(etaC)+' / '+pct(etaD)+' %',345,596,14,'left',dim);
 const available=Number.isFinite(b?.disponibilidad?.baterias_kw)?fmt(b.disponibilidad.baterias_kw)+' kW':'N/D';
 text('DISP. '+(b?.disponibilidad?.ventana_s??'—')+' s: '+available,660,596,14,'left',dim);
 ctx.restore();
}
window.AresBaterias={draw};
})();
