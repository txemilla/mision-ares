/* ARES · Armario 06 · control del reactor
 * Posiciones físicas independientes. Funciones pendientes de aprobación.
 * No inicia sesiones, no consulta el Worker y no modifica la simulación.
 */
window.AresArmarioReactor=(()=>{
 'use strict';
 const base='images/ingenieria/equipos/06_control_reactor/indicadores/';
 const W=1044,H=1506;
 // Coordenadas de las lentes (no de las placas metálicas) en armario.webp.
 const slots=[
  {id:'A1',tipo:'cuadrado',x:721,y:374,w:46,h:34},
  {id:'A2',tipo:'cuadrado',x:785,y:374,w:46,h:34},
  {id:'A3',tipo:'cuadrado',x:848,y:374,w:45,h:34},
  {id:'A4',tipo:'cuadrado',x:721,y:429,w:46,h:33},
  {id:'A5',tipo:'cuadrado',x:785,y:429,w:46,h:33},
  {id:'A6',tipo:'cuadrado',x:848,y:429,w:45,h:33},
  {id:'B1',tipo:'cuadrado',x:732,y:525,w:53,h:37},
  {id:'B2',tipo:'cuadrado',x:828,y:525,w:51,h:37},
  {id:'C1',tipo:'circulo',x:722,y:695,w:50,h:48},
  {id:'C2',tipo:'circulo',x:842,y:694,w:49,h:49},
  {id:'D1',tipo:'cuadrado',x:829,y:802,w:67,h:72}
 ];
 // Único punto de asignación funcional. Cuando se apruebe una función:
 // { nombre: 'nombre aprobado', resolver: datos => 'verde' | 'amarillo' | 'rojo' | 'apagado' }
 // No deducir averías a partir de ausencia de datos o de una parada programada.
 const funciones=Object.fromEntries(slots.map(s=>[s.id,{nombre:null,resolver:null}]));
 const modos=['auto','verde','amarillo','rojo','apagado'];
 const coloresPermitidos=new Set(modos.slice(1));
 const nombres={verde:'VERDE',amarillo:'ÁMBAR',rojo:'ROJO',apagado:'APAGADO'};
 let mode=0,visible=false,nodes=[],objetivo='todos';
 function colors(t,nave){
  const out=Object.fromEntries(slots.map(s=>[s.id,'apagado']));
  if(!t?.authorized||t.status!=='LECTURA REMOTA'||!t.data?.balance||!nave||t.data.nave?.id!==nave)return out;
  for(const s of slots){
   const f=funciones[s.id];
   if(!f.nombre||typeof f.resolver!=='function')continue;
   try{const c=f.resolver(t.data);if(coloresPermitidos.has(c))out[s.id]=c;}catch(_){/* sin lectura válida: apagado */}
  }
  return out;
 }
 function init(){
  if(nodes.length)return;
  const root=document.getElementById('reactorIndicadores');
  const select=document.getElementById('reactorPruebaObjetivo');
  for(const s of slots){
   const lens=document.createElement('span');
   lens.className='reactor-lente '+s.tipo;lens.dataset.indicador=s.id;lens.hidden=true;
   Object.assign(lens.style,{left:s.x/W*100+'%',top:s.y/H*100+'%',width:s.w/W*100+'%',height:s.h/H*100+'%'});
   const img=document.createElement('img');img.alt='';lens.append(img);root.append(lens);
   nodes.push({lens,img,s});
   const option=document.createElement('option');option.value=s.id;option.textContent=s.id;select.append(option);
  }
  select.addEventListener('change',()=>{objetivo=select.value;paint();});
  // Carga anticipada de los seis recursos una sola vez, sin llamadas al motor.
  for(const tipo of ['cuadrado','circulo'])for(const color of ['verde','amarillo','rojo']){
   const img=new Image();img.src=base+tipo+'_'+color+'.webp';
  }
 }
 function paint(){
  if(!visible)return;
  const nave=typeof selectedShip==='string'?selectedShip:null;
  const map=colors(window.AresTelemetria,nave);
  const automatico=mode===0;
  for(const {lens,img,s} of nodes){
   const color=automatico?map[s.id]:(objetivo==='todos'||objetivo===s.id?modos[mode]:'apagado');
   lens.hidden=color==='apagado';lens.dataset.color=color;
   if(!lens.hidden){const src=base+s.tipo+'_'+color+'.webp';if(img.getAttribute('src')!==src)img.src=src;}
  }
  document.getElementById('reactorPrueba').textContent=automatico?'PRUEBA DE LUCES':'PRUEBA: '+nombres[modos[mode]];
  document.getElementById('reactorEstado').textContent=automatico?'FUNCIONES PENDIENTES · TESTIGOS SIN ASIGNAR':'PRUEBA LOCAL · '+objetivo.toUpperCase()+' · '+nombres[modos[mode]]+' · NO REPRESENTA LA NAVE';
 }
 function show(active){
  if(active)init();
  visible=active;mode=0;objetivo='todos';
  document.getElementById('reactorIndicadores').hidden=!active;
  document.getElementById('reactorPruebaControles').hidden=!active;
  document.getElementById('reactorPruebaObjetivo').value='todos';
  if(!active)for(const {lens} of nodes)lens.hidden=true;
  paint();
 }
 function next(){if(!visible)return;mode=(mode+1)%modos.length;paint();}
 return {show,next,render:paint,colors,funciones};
})();
