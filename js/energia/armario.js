/* ARES 05: testigos de solo lectura y prueba visual local.
 * A, C, D, E: criterios del esquema de indicadores; B/G pendientes.
 * F no tiene alojamiento en la imagen actual. No modifica la simulación.
 */
window.AresArmario=(()=>{
 const base='images/ingenieria/equipos/05_gestion_energetica/indicadores/';
 const slots=[['A','horizontal',1072,337,178,94],['B','cuadrado',1086,574,53,52],['C','cuadrado',1186,574,53,52],['D','circulo',1098,650,40,40],['E','circulo',1098,698,40,40],['G','cuadrado',1157,642,95,96]];
 const modes=['auto','apagado','verde','amarillo','rojo'];
 let mode=0,nodes=[],visible=false;
 const finite=v=>typeof v==='number'&&Number.isFinite(v);
 function colors(t){
   const out={A:'apagado',B:'apagado',C:'apagado',D:'apagado',E:'apagado',G:'apagado'};
   // Una lectura anterior o una sesión caducada nunca equivalen a una avería.
   if(!t?.authorized||t.status!=='LECTURA REMOTA'||!t.data?.balance)return out;
   const b=t.data.balance,s=b.state||t.data.energia?.estado,r=b.reactor_info;
   out.C='verde';
   // La capacidad disponible, no la producción instantánea, se compara con el nominal.
   const cap=r?.potencia_disponible_kw;
   if(s?.reactor===false||r?.salida_energizada===false||cap===0)out.A='rojo';
   else if(finite(cap)&&cap>0)out.A=cap<90*.9?'amarillo':'verde';
   // Red indisponible o protección disparada: fallo de distribución.
   const net=s?.net,tripped=s?.tripped;
   if(net&&['A','B','E'].every(k=>typeof net[k]==='boolean')&&tripped&&['A','B'].every(k=>typeof tripped[k]==='boolean')){
     if(['A','B','E'].some(k=>net[k]===false)||tripped.A||tripped.B)out.D='rojo';
     else if(b.attempted&&['A','B'].every(k=>finite(b.attempted[k]))){
       out.D=(b.attempted.A>60||b.attempted.B>60)?'amarillo':'verde';
     }
   }
   // Estado de carga conjunto: 2 × 60 kWh, umbrales del panel de referencia.
   const banks=s?.banks;
   if(Array.isArray(banks)&&banks.length===2&&banks.every(v=>finite(v)&&v>=0&&v<=60)){
     const soc=(banks[0]+banks[1])/120*100;
     out.E=soc>=80?'verde':soc>=20?'amarillo':'rojo';
   }
   return out;
 }
 function init(){
   const root=document.getElementById('armarioIndicadores');if(nodes.length)return;
   for(const [id,type,x,y,w,h] of slots){
     const el=document.createElement('img');el.alt='';el.dataset.indicador=id;
     Object.assign(el.style,{left:x/1341*100+'%',top:y/1173*100+'%',width:w/1341*100+'%',height:h/1173*100+'%'});
     el.hidden=true;root.append(el);nodes.push({el,type,id});
   }
 }
 function paint(){
   if(!visible)return;
   window.AresMonitorArmario?.render();
   const t=window.AresTelemetria, auto=mode===0, map=colors(t);
   for(const {el,type,id} of nodes){
     const color=auto?map[id]:modes[mode];
     el.hidden=color==='apagado';
     if(el.hidden)continue;
     const fallback=type==='horizontal'&&color==='rojo';
     const src=base+type+'_'+(fallback?'amarillo':color)+'.webp';
     if(el.getAttribute('src')!==src)el.src=src;
     el.style.filter=fallback?'hue-rotate(-43deg) saturate(1.35)':'';
   }
   document.getElementById('armarioPrueba').textContent=auto?'PRUEBA DE LUCES':'PRUEBA: '+modes[mode].toUpperCase();
   document.getElementById('armarioConexion').textContent=t?.authorized?'ACTUALIZAR LECTURA':'CONECTAR TELEMETRÍA';
   document.getElementById('armarioEstado').textContent=auto?(t?.status||'SIN CONEXIÓN')+' · TESTIGOS A/C/D/E':'PRUEBA LOCAL · NO REPRESENTA LA NAVE';
 }
 function show(active){
   init();visible=active;mode=0;
   for(const id of ['armarioMonitor','armarioIndicadores','armarioPrueba','armarioConexion','armarioEstado'])document.getElementById(id).hidden=!active;
   paint();
 }
 function next(){if(!visible)return;mode=(mode+1)%modes.length;paint();}
 return {show,next,render:paint,colors};
})();
