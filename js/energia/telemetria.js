/* Lectura remota compartida de los terminales 05 y 06. Orden docente específica del 06. */
window.AresTelemetria=(()=>{
 const base='https://ares-motor.morales-chema.workers.dev';
 let samples=[], sampleShip=null, aulaDesde=null;
 // Historial local de la nave: navegar no equivale a abandonar la misión.
 function clearSamples(){samples=[];sampleShip=null;aulaDesde=null;}
 let ship=null, token=null, expiry=0, timer=null, epoch=0, busy=false, data=null, status='SIN CONEXIÓN', controller=null;
 const notify=()=>{window.AresTerminal?.render();window.AresArmario?.render();window.AresArmarioReactor?.render();window.AresConsolaReactor?.render();window.AresAulaRed?.render();};
 const valid=()=>token&&Date.now()/1000<expiry;
 async function request(path,credential,method='GET',signal,body){
  const headers={Authorization:'Bearer '+credential};
  const options={method,headers,cache:'no-store',signal};
  if(body!==undefined){headers['Content-Type']='application/json';options.body=JSON.stringify(body);}
  const r=await fetch(base+path,options);
  const d=await r.json();if(!r.ok){const e=new Error(typeof d.error==='string'?d.error:'HTTP '+r.status);e.status=r.status;throw e;}return d;
 }
 function stop(){epoch++;clearTimeout(timer);timer=null;controller?.abort();controller=null;busy=false;}
 function schedule(){clearTimeout(timer);if(ship&&valid())timer=setTimeout(refresh,60000);}
 async function refresh(){
  if(!ship||busy)return;
  if(!valid()){clearSamples();status='IDENTIFICACIÓN REQUERIDA';data=null;notify();return;}
  if(document.hidden){schedule();return;}
  const e=epoch,id=ship;busy=true;controller=new AbortController();
  try{const d=await request('/api/naves/'+id+'/balance'+(id==='ARES-00'&&Number.isFinite(aulaDesde)?'?aula_desde='+encodeURIComponent(aulaDesde):''),token,'GET',controller.signal);
   if(e!==epoch)return;
   if(d.nave?.id!==id||!d.balance||!Number.isFinite(d.balance.gen))throw Error('Balance incompatible');
   if(id==='ARES-00'&&d.aula_energia?.version==='AULA-ENERGIA-0.1'&&Number.isFinite(d.aula_energia.inicio_h))aulaDesde=d.aula_energia.inicio_h;
   data=d;status='LECTURA REMOTA';
   const b=d.balance,h=d.energia?.estado?.hours;if(b.fisica?.estado!=='BLOQUEADO'&&[h,b.gen,b.fuel,b.demand,b.served].every(Number.isFinite)){
    const a={h,gen:b.gen+b.fuel,demand:b.demand,served:b.served};
    const x=b.fisica?.transicion_energetica?.ensayo_disponibilidad;
    const inicio=d.energia?.estado?.rn300?.parada_ensayo?.inicio_h;
    if(x&&Number.isFinite(inicio))a.ensayo={inicio,t:x.tiempo_s,pct:x.disponibilidad_relativa_pct,
      disp:x.disponibilidad_kw,gen:x.potencia_kw,pem:x.pem_kw,bat:x.baterias_kw,demand:x.demanda_kw,deficit:x.deficit_kw};
    const rotor=b.fisica?.transicion_energetica?.rotor_docente;
    if(a.ensayo&&rotor?.tipo==='LECTURA'&&[rotor.giro_relativo_pct,rotor.energia_cinetica_ue].every(Number.isFinite))
      a.ensayo.rotor={giro:rotor.giro_relativo_pct,energia:rotor.energia_cinetica_ue};
    // Una vuelta a un tiempo anterior inicia otro conjunto de muestras.
    if(samples.length&&h<samples.at(-1).h)samples=[];
    sampleShip=id;
    if(samples.at(-1)?.h===h){
     if(!a.ensayo&&samples.at(-1).ensayo)a.ensayo=samples.at(-1).ensayo;
     samples[samples.length-1]=a;
    }else samples.push(a);
    if(samples.length>240)samples.shift();
   }
  }catch(err){if(e!==epoch)return;if(err.status===401||err.status===403){clearSamples();token=null;expiry=0;data=null;status='IDENTIFICACIÓN REQUERIDA';}else status=data?'LECTURA ANTERIOR · SIN ENLACE':'SIN ENLACE';}
  finally{if(e===epoch){busy=false;controller=null;notify();schedule();}}
 }
 async function login(key){
  if(!ship||busy)return false;const e=epoch,id=ship;busy=true;status='CONECTANDO';notify();controller=new AbortController();
  try{const d=await request(id==='ARES-00'?'/api/login':'/api/login/'+id,key,'POST',controller.signal);
   if(e!==epoch)return false;
   if(d.nave_id!==id||d.rol!==(id==='ARES-00'?'DOCENTE':'TRIPULACION')||!d.token||!Number.isFinite(d.expira)||d.expira<=Date.now()/1000)throw Error('Sesión incompatible');
   token=d.token;expiry=d.expira;return true;
  }catch(err){if(e===epoch){status=err.status===401?'CLAVE INCORRECTA':'ACCESO NO DISPONIBLE';notify();}return false;}
  finally{if(e===epoch){busy=false;controller=null;if(valid())refresh();}}
 }
 // Única nueva operación de simulación: no exponer el token al controlador del 06.
 async function ordenVirtual(kind,version){
  if(ship!=='ARES-00'||!valid()||status!=='LECTURA REMOTA'||data?.nave?.id!=='ARES-00')
   throw Error('Conecta la telemetría docente de ARES-00');
  if(busy)throw Error('Hay una consulta en curso. Reintenta al terminar.');
  const e=epoch;clearTimeout(timer);timer=null;busy=true;controller=new AbortController();notify();
  try{
   const d=await request('/api/reactor/'+kind,token,'POST',controller.signal,kind==='recuperacion'?{confirmar:true,version_estado:version}:{confirmar:true});
   if(e!==epoch)throw Error('Sesión cambiada: verifica la orden al volver a conectar');
   if(d.ok!==true||d.nave_id!=='ARES-00'||d.estado!=='PENDIENTE'||!Number.isFinite(d.tiempo_simulado_h))
    throw Error('Respuesta no verificable: actualiza la lectura antes de repetir');
   return d;
  }catch(err){
   if(e===epoch&&(err.status===401||err.status===403)){
    clearSamples();token=null;expiry=0;data=null;status='IDENTIFICACIÓN REQUERIDA';
   }
   if(!err.status)throw Error('Confirmación no recibida. Actualiza la lectura antes de repetir la orden.');
   throw err;
  }finally{
   if(e===epoch){busy=false;controller=null;notify();if(valid())refresh();}
  }
 }
 // Operaciones del escenario de aula: el token permanece en este módulo.
 async function ordenAula(accion,turnos){
  if(ship!=='ARES-00'||!valid()||status!=='LECTURA REMOTA'||data?.nave?.id!=='ARES-00')
   throw Error('Conecta la telemetría docente de ARES-00');
  if(busy)throw Error('Consulta en curso. Reintenta al terminar.');
  if(!['iniciar','avanzar','cerrar'].includes(accion)||
     (accion==='avanzar'&&(!Number.isInteger(turnos)||turnos<1||turnos>60)))
   throw Error('Orden de aula no válida');
  const e=epoch,expected=data.nave.version_estado,credential=token;
  clearTimeout(timer);timer=null;busy=true;controller=new AbortController();notify();
  try{
   const clock=await request('/api/reloj',credential,'GET',controller.signal);
   if(e!==epoch)throw Error('Sesión cambiada');
   const n=clock.naves?.find(x=>x.id==='ARES-00');
   if(clock.reloj?.estado!=='PAUSADO'||n?.reloj_pausado!==1)throw Error('Pausa el reloj maestro y ARES-00 en el puente');
   if(!Number.isSafeInteger(expected)||n.version_estado!==expected||!Number.isSafeInteger(clock.reloj.version))
    throw Error('Lectura desactualizada. Espera la actualización y vuelve a confirmar.');
   const body={accion,confirmar:true,version_estado:expected,version_reloj:clock.reloj.version};
   if(accion==='avanzar')body.turnos=turnos;
   const d=await request('/api/reloj/aula-energia',credential,'POST',controller.signal,body);
   if(e!==epoch)throw Error('Sesión cambiada: verifica la orden al reconectar');
   if(d.ok!==true||d.nave_id!=='ARES-00'||d.version_estado!==expected+1||d.aula_red?.version!=='AULA-RED-0.1')
    throw Error('Respuesta no verificable. Actualiza antes de repetir.');
   data={...data,nave:{...data.nave,version_estado:d.version_estado},
      energia:{...data.energia,estado:{...data.energia.estado,aula_red:d.aula_red}}};
   return d.aula_red;
  }catch(err){
   if(e===epoch&&(err.status===401||err.status===403)){
    clearSamples();token=null;expiry=0;data=null;status='IDENTIFICACIÓN REQUERIDA';
   }else if(e===epoch&&!err.status){status='LECTURA ANTERIOR · VERIFICAR ENSAYO';}
   throw err;
  }finally{if(e===epoch){busy=false;controller=null;notify();if(valid())refresh();}}
 }
 const solicitarParada=()=>ordenVirtual('parada');
 const solicitarRecuperacion=version=>ordenVirtual('recuperacion',version);
 function leave(){window.AresAlarmas?.reset();stop();const old=token;token=null;expiry=0;ship=null;data=null;status='SIN CONEXIÓN';if(old)request('/api/logout',old,'POST').catch(()=>{});notify();}
 function enter(id){if(sampleShip!==null&&sampleShip!==id)clearSamples();if(ship===id){if(!valid()&&status==='LECTURA REMOTA'){data=null;status='IDENTIFICACIÓN REQUERIDA';}notify();return;}leave();ship=id;status='IDENTIFICACIÓN REQUERIDA';notify();}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ship&&valid())refresh();});
 return {enter,leave,clearSamples,login,refresh,ordenAula,solicitarParada,solicitarRecuperacion,get samples(){return valid()&&ship===sampleShip?samples.slice():[];},get busy(){return busy;},get data(){return data;},get status(){return status;},get authorized(){return !!valid();}};
})();
