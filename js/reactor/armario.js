/* ARES · Armario 06 · control del reactor
 * Posiciones físicas independientes. Funciones aprobadas por el profesor.
 * Usa la telemetría compartida del 05, de solo lectura. Sin consultas propias.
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
 // Política de presentación derivada SOLO de campos reales de Worker v0.4.10.
 // El 1e-8 elimina residuos numéricos; no es un umbral de alarma física.
 const EPS=1e-8;
 const estados=new Set(['ENSAYO_NORMAL','ENSAYO_PARADA','ENSAYO_REPOSO','ENSAYO_RECUPERACION','BLOQUEADO']);
 const tnormal=f=>f.estado==='ENSAYO_NORMAL';
 const transicion=f=>f.estado==='ENSAYO_PARADA'||f.estado==='ENSAYO_RECUPERACION';
 const num=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
 const r=(color,texto)=>({color,texto});
 const sinDato=()=>r('apagado','SIN DATO VALIDADO');
 const kw=v=>v>EPS&&v<.01?'<0,01 kW':v.toLocaleString('es-ES',{maximumFractionDigits:2})+' kW';
 function potencia(v,f){
  if(!num(v))return sinDato();
  return v<=EPS?r('apagado','SIN PRODUCCIÓN · '+kw(v)):r(transicion(f)?'amarillo':'verde',kw(v)+(transicion(f)?' · TRANSICIÓN':' · ACTIVA'));
 }
 function auxiliar(f){
  const a=f.refrigeracion?.auxiliar;
  if(a==='SIN_SUMINISTRO')return r('rojo','SIN SUMINISTRO');
  if(a==='ACTIVA')return r('verde','ACTIVA');
  if(a==='REPOSO'||a==='INACTIVA')return r('apagado',a);
  if(a==='PENDIENTE_VALIDACION')return r('apagado','PENDIENTE DE VALIDACIÓN');
  return sinDato();
 }
 function deficitCalor(d){const v=d.balance.reactor_info?.deficit_termico_kw;return num(v)&&v>EPS;}
 const funciones={
  A1:{nombre:'Generación térmica RN-300',resolver:(d,f)=>potencia(f.RN300?.aporte_kw,f)},
  A2:{nombre:'Transferencia térmica',resolver:(d,f)=>potencia(f.RN300?.transferencia_kw,f)},
  A3:{nombre:'Conversión eléctrica BR-90',resolver:(d,f)=>potencia(f.BR90?.electricidad_kw,f)},
  A4:{nombre:'Refrigeración auxiliar',resolver:(d,f)=>auxiliar(f)},
  A5:{nombre:'Cogeneración',resolver:(d,f)=>deficitCalor(d)?r('amarillo','DEMANDA TÉRMICA NO CUBIERTA · '+kw(d.balance.reactor_info.deficit_termico_kw)):potencia(f.RN300?.calor_util_kw,f)},
  A6:{nombre:'Disponibilidad de generación eléctrica',resolver:(d,f)=>{
   const i=d.balance.reactor_info,v=i?.potencia_disponible_kw;
   if(!num(v)||typeof i?.salida_energizada!=='boolean')return sinDato();
   if(!i.salida_energizada||v<=EPS)return r('apagado','SALIDA NO ENERGIZADA · '+kw(v));
   return r(transicion(f)?'amarillo':'verde','DISPONIBLE · '+kw(v));
  }},
  B1:{nombre:'Arranque y recuperación',resolver:(d,f)=>f.estado==='ENSAYO_RECUPERACION'?r('amarillo','RECUPERACIÓN VIRTUAL EN CURSO'):r('apagado','SIN ARRANQUE EN CURSO')},
  B2:{nombre:'Parada y reposo',resolver:(d,f)=>f.estado==='ENSAYO_PARADA'?r('amarillo','PARADA VIRTUAL EN CURSO'):f.estado==='ENSAYO_REPOSO'?r('verde','REPOSO ESTABLE'):r('apagado','SIN PARADA NI REPOSO')},
  C1:{nombre:'Estado general RN-300',resolver:(d,f)=>tnormal(f)?r('verde','RÉGIMEN NORMAL'):transicion(f)?r('amarillo',f.estado==='ENSAYO_PARADA'?'PARADA':'RECUPERACIÓN'):r('apagado','REPOSO')},
  C2:{nombre:'Estado general BR-90',resolver:(d,f)=>{
   if(f.estado==='ENSAYO_RECUPERACION')return r('amarillo','RECUPERACIÓN VIRTUAL'+(num(f.BR90?.electricidad_kw)?' · '+kw(f.BR90.electricidad_kw):''));
   if(f.BR90?.estado==='DETENIDO')return r('apagado','DETENIDO');
   const v=f.BR90?.electricidad_kw;
   if(!num(v))return sinDato();
   return v>EPS?r(transicion(f)?'amarillo':'verde','CONVERSIÓN ACTIVA · '+kw(v)):r('apagado','SIN CONVERSIÓN');
  }},
  D1:{nombre:'Alarma general',resolver:(d,f)=>{
   if(f.estado==='BLOQUEADO')return r('rojo','MODELO VIRTUAL BLOQUEADO'+(typeof f.motivo==='string'?' · '+f.motivo:''));
   if(f.refrigeracion?.auxiliar==='SIN_SUMINISTRO')return r('rojo','REFRIGERACIÓN AUXILIAR SIN SUMINISTRO');
   if(deficitCalor(d))return r('amarillo','DEMANDA TÉRMICA NO CUBIERTA');
   return r('apagado','SIN AVISO EN LAS SEÑALES EVALUADAS');
  }}
 };
 const modos=['auto','verde','amarillo','rojo','apagado'];
 const coloresPermitidos=new Set(modos.slice(1));
 const nombres={verde:'VERDE',amarillo:'ÁMBAR',rojo:'ROJO',apagado:'APAGADO'};
 let mode=0,visible=false,nodes=[],objetivo='todos',enfoque=null;
 function lectura(t,nave){
  if(nave!=='ARES-00')return 'MODELO FÍSICO PENDIENTE DE VALIDACIÓN EN ESTA NAVE';
  if(!t?.authorized)return t?.status==='CONECTANDO'?'CONECTANDO':t?.status==='LECTURA REMOTA'?'IDENTIFICACIÓN REQUERIDA':t?.status||'IDENTIFICACIÓN REQUERIDA';
  if(t.status!=='LECTURA REMOTA')return t.status||'SIN CONEXIÓN';
  if(t.data?.nave?.id!==nave||!estados.has(t.data?.balance?.fisica?.estado))return 'SIN MODELO FÍSICO VALIDADO';
  return null;
 }
 function detalles(t,nave){
  const error=lectura(t,nave);
  const out=Object.fromEntries(slots.map(s=>[s.id,r('apagado',error||'SIN DATO VALIDADO')]));
  if(error)return out;
  const f=t.data.balance.fisica;
  for(const s of slots){
   if(f.estado==='BLOQUEADO'&&s.id!=='D1'){out[s.id]=r('apagado','MODELO VIRTUAL BLOQUEADO · DATO NO VÁLIDO');continue;}
   try{const v=funciones[s.id].resolver(t.data,f);if(coloresPermitidos.has(v?.color))out[s.id]=v;}catch(_){}
  }
  return out;
 }
 function colors(t,nave){return Object.fromEntries(Object.entries(detalles(t,nave)).map(([id,v])=>[id,v.color]));}
 function init(){
  if(nodes.length)return;
  const root=document.getElementById('reactorIndicadores');
  const select=document.getElementById('reactorPruebaObjetivo');
  for(const s of slots){
   const lens=document.createElement('span');
   lens.className='reactor-lente '+s.tipo;lens.dataset.indicador=s.id;lens.hidden=true;lens.setAttribute('aria-hidden','true');
   Object.assign(lens.style,{left:s.x/W*100+'%',top:s.y/H*100+'%',width:s.w/W*100+'%',height:s.h/H*100+'%'});
   const img=document.createElement('img');img.alt='';lens.append(img);root.append(lens);
   // El área informativa permanece accesible aun cuando la lente esté apagada.
   const info=document.createElement('span');info.className='reactor-testigo-info';info.tabIndex=0;
   info.setAttribute('role','img');
   Object.assign(info.style,{left:s.x/W*100+'%',top:s.y/H*100+'%',width:s.w/W*100+'%',height:s.h/H*100+'%'});
   const activar=()=>{enfoque=s.id;mostrarDetalle();};
   const desactivar=()=>{if(enfoque===s.id){enfoque=null;mostrarDetalle();}};
   info.addEventListener('mouseenter',activar);info.addEventListener('mouseleave',desactivar);
   info.addEventListener('focus',activar);info.addEventListener('blur',desactivar);
   root.append(info);nodes.push({lens,img,s,info});
   const option=document.createElement('option');option.value=s.id;option.textContent=s.id+' · '+funciones[s.id].nombre;select.append(option);
  }
  select.addEventListener('change',()=>{objetivo=select.value;paint();});
  // Carga anticipada de los seis recursos una sola vez, sin llamadas al motor.
  for(const tipo of ['cuadrado','circulo'])for(const color of ['verde','amarillo','rojo']){
   const img=new Image();img.src=base+tipo+'_'+color+'.webp';
  }
 }
 function mostrarDetalle(){
  const target=document.getElementById('reactorDetalle');
  const n=nodes.find(n=>n.s.id===enfoque);
  target.textContent=n?n.info.title:'';
 }
 function paint(){
  if(!visible)return;
  const nave=typeof selectedShip==='string'?selectedShip:null;
  const t=window.AresTelemetria,map=detalles(t,nave),automatico=mode===0;
  for(const {lens,img,s,info} of nodes){
   const v=automatico?map[s.id]:(objetivo==='todos'||objetivo===s.id?r(modos[mode],'PRUEBA LOCAL · '+nombres[modos[mode]]):r('apagado','PRUEBA LOCAL · NO SELECCIONADO'));
   const color=v.color;
   lens.hidden=color==='apagado';lens.dataset.color=color;
   if(!lens.hidden){const src=base+s.tipo+'_'+color+'.webp';if(img.getAttribute('src')!==src)img.src=src;}
   info.title=s.id+' · '+funciones[s.id].nombre+' · '+v.texto;
   info.setAttribute('aria-label',info.title);
  }
  const connect=document.getElementById('reactorConexion');
  connect.hidden=nave!=='ARES-00';
  connect.textContent=t?.authorized?'ACTUALIZAR LECTURA':'CONECTAR TELEMETRÍA';
  document.getElementById('reactorPrueba').textContent=automatico?'PRUEBA DE LUCES':'PRUEBA: '+nombres[modos[mode]];
  document.getElementById('reactorEstado').textContent=automatico?(lectura(t,nave)||'LECTURA REMOTA · SOLO LECTURA'):'PRUEBA LOCAL · '+objetivo.toUpperCase()+' · '+nombres[modos[mode]]+' · NO REPRESENTA LA NAVE';
  mostrarDetalle();
 }
 function show(active){
  if(active)init();
  visible=active;mode=0;objetivo='todos';enfoque=null;
  document.getElementById('reactorIndicadores').hidden=!active;
  document.getElementById('reactorPruebaControles').hidden=!active;
  document.getElementById('reactorPruebaObjetivo').value='todos';
  if(!active)for(const {lens} of nodes)lens.hidden=true;
  paint();
 }
 function next(){if(!visible)return;mode=(mode+1)%modos.length;paint();}
 return {show,next,render:paint,colors,detalles,funciones};
})();
