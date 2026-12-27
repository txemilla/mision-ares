/* Terminal 05: esquema funcional de almacenamiento; sin telemetría ni maniobras. */
(function(){
'use strict';
function draw(ctx){
 ctx.save();
 const ink='#a2e8ad',dim='#78b987',wire='#70b77d',bg='#06100a';
 function text(s,x,y,size=17,align='center',color=ink){ctx.font=size+'px monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);}
 function line(points,dash=[]){ctx.save();ctx.strokeStyle=wire;ctx.lineWidth=1.6;ctx.setLineDash(dash);ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();ctx.restore();}
 function box(x,y,w,h,dash=[]){ctx.fillStyle=bg;ctx.fillRect(x,y,w,h);ctx.save();ctx.strokeStyle=wire;ctx.lineWidth=1.3;ctx.setLineDash(dash);ctx.strokeRect(x,y,w,h);ctx.restore();}
 function arrow(x,y,dir){line([[x-dir*8,y-5],[x,y],[x-dir*8,y+5]]);}
 function bank(y,n){box(34,y,278,142);text('BANCO '+n,173,y+26,19);text('Li-ion · 60 kWh',173,y+49,17);box(105,y+65,136,35);line([[241,y+75],[248,y+75],[248,y+90],[241,y+90]]);text('−',122,y+88,19);text('+',223,y+88,19);text('RESERVA 10 %',173,y+126,15,'center',dim);}
 bank(135,'01');bank(327,'02');
 // Independent functional paths, not a physical wiring specification.
 for(const y of [206,398]){line([[312,y],[400,y]]);arrow(393,y,1);arrow(319,y,-1);text('CC',356,y-12,15,'center',dim);}
 box(400,135,222,334,[6,4]);text('GESTIÓN',511,208,20);text('DE BATERÍAS',511,234,20);line([[424,251],[598,251]]);text('CARGA / DESCARGA',511,280,16);text('PROTECCIÓN',511,309,16);text('CONVERSIÓN',511,338,16);text('Topología',511,411,15,'center',dim);text('por definir',511,432,15,'center',dim);
 line([[622,255],[716,255]]);arrow(629,255,-1);text('CARGA',669,239,15);line([[622,350],[716,350]]);arrow(709,350,1);text('DESCARGA',669,334,15);
 box(716,202,220,202,[6,4]);text('DISTRIBUCIÓN',826,264,19);text('A / B / E',826,290,20);text('Acoplamiento',826,339,15,'center',dim);text('funcional',826,360,15,'center',dim);
 line([[24,493],[936,493]]);text('CAPACIDAD NOMINAL',24,518,15,'left',dim);text('120 kWh',24,546,23,'left');text('LÍMITE CARGA / DESCARGA',345,518,15,'left',dim);text('30 / 60 kW',345,546,23,'left');text('RENDIMIENTO C / D',716,518,15,'left',dim);text('95 / 95 %',716,546,23,'left');
 line([[24,582],[936,582]]);text('ALMACENAMIENTO DE TRANSICIÓN · VALORES NOMINALES · SIN ESTADOS OPERATIVOS',24,600,14,'left',dim);
 ctx.restore();
}
window.AresBaterias={draw};
})();
