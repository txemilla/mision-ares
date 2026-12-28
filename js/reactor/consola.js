/* ARES · Terminal 06 · navegación de la consola RN-300/BR-90.
 * Reutiliza el marco físico, la sesión y la lectura del terminal 05.
 * No incluye operaciones ni controles de simulación. */
window.AresConsolaReactor=(()=>{
 'use strict';
 const C={text:'#a2e8ad',dim:'#78b987',wire:'#386c44',bg:'#030805'};
 const pages=[
  {name:'GENERAL',title:'RN-300 / BR-90',draw:ctx=>window.AresReactorDetalle.draw(ctx)}
 ];
 let active=0,mode='page',visible=false;
 const canvas=()=>document.getElementById('reactorSynoptic');
 const docente=()=>typeof selectedShip==='string'&&selectedShip==='ARES-00';
 function status(){
  if(!docente())return 'ESQUEMA · SIN MODELO VALIDADO';
  const t=window.AresTelemetria;
  if(t?.status==='LECTURA REMOTA'&&(!t.authorized||t.data?.nave?.id!=='ARES-00'))return 'IDENTIFICACIÓN REQUERIDA';
  return t?.status||'SIN CONEXIÓN';
 }
 function render(){
  const c=canvas();if(!visible||!c||c.hidden)return;
  const ctx=c.getContext('2d');if(!ctx)return;
  ctx.clearRect(0,0,c.width,c.height);
  ctx.save();
  function text(s,x,y,size=17,align='left',color=C.text){
   ctx.font=size+'px monospace';ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);
  }
  function line(y){ctx.strokeStyle=C.wire;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(24,y);ctx.lineTo(936,y);ctx.stroke();}
  text('TERMINAL 06 // '+(mode==='menu'?'ÍNDICE':mode==='help'?'AYUDA':pages[active].title),24,36,20);
  line(52);
  text('CONTROL DEL REACTOR · SOLO LECTURA',24,76,15,'left',C.dim);
  text(status(),936,76,15,'right',C.dim);
  if(mode==='menu'){
   pages.forEach((p,i)=>text((i===active?'› ':'  ')+String(i+1).padStart(2,'0')+' · '+p.title,48,136+i*48,22));
   text('FLECHAS: SELECCIONAR · ÍNDICE: ABRIR',48,198+pages.length*48,17,'left',C.dim);
  }else if(mode==='help'){
   const lines=[
    'FLECHAS: cambiar pantalla disponible',
    'ÍNDICE: mostrar o cerrar la lista de pantallas',
    'AYUDA: mostrar u ocultar estas instrucciones',
    docente()?'IDENTIFICADOR DE NAVE: conectar / actualizar':'IDENTIFICADOR: modelo físico aún no validado en esta nave',
    'VOLVER: regresar al armario 06',
    'La consulta de datos no modifica el estado de simulación.'
   ];
   lines.forEach((s,i)=>text(s,40,130+i*48,18));
  }else{
   pages[active].draw(ctx);
  }
  // Barra de navegación idéntica en estilo al terminal 05, solo páginas disponibles.
  const width=Math.min(150,912/pages.length);
  pages.forEach((p,i)=>{
   const x=24+i*width;
   if(i===active){ctx.fillStyle=C.text;ctx.fillRect(x,610,width-2,26);}
   text(p.name,x+(width-2)/2,628,15,'center',i===active?C.bg:C.text);
  });
  text(String(active+1).padStart(2,'0')+' / '+String(pages.length).padStart(2,'0'),936,628,15,'right',C.dim);
  ctx.restore();
 }
 function show(on){visible=on;active=0;mode='page';const c=canvas();if(c)c.hidden=!on;render();}
 function action(a){
  if(!visible)return;
  if(a==='connect'){
   if(docente())window.AresTerminal.action('connect');
   else mode='help';
  }else if(a==='prev'||a==='next'){
   active=(active+(a==='next'?1:pages.length-1))%pages.length;
   if(mode==='help')mode='page';
  }else if(a==='menu')mode=mode==='menu'?'page':'menu';
  else if(a==='help')mode=mode==='help'?'page':'help';
  render();
 }
 return {show,render,action};
})();
