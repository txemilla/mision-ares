/* Lectura remota compartida de los terminales 05 y 06. Sin escrituras de simulación. */
window.AresTelemetria=(()=>{
 const base='https://ares-motor.morales-chema.workers.dev';
 let ship=null, token=null, expiry=0, timer=null, epoch=0, busy=false, data=null, status='SIN CONEXIÓN', controller=null;
 const notify=()=>{window.AresTerminal?.render();window.AresArmario?.render();window.AresArmarioReactor?.render();window.AresConsolaReactor?.render();};
 const valid=()=>token&&Date.now()/1000<expiry;
 async function request(path,credential,method='GET',signal){
  const r=await fetch(base+path,{method,headers:{Authorization:'Bearer '+credential},cache:'no-store',signal});
  const d=await r.json();if(!r.ok){const e=new Error('HTTP '+r.status);e.status=r.status;throw e;}return d;
 }
 function stop(){epoch++;clearTimeout(timer);timer=null;controller?.abort();controller=null;busy=false;}
 function schedule(){clearTimeout(timer);if(ship&&valid())timer=setTimeout(refresh,60000);}
 async function refresh(){
  if(!ship||busy)return;
  if(!valid()){status='IDENTIFICACIÓN REQUERIDA';data=null;notify();return;}
  if(document.hidden){schedule();return;}
  const e=epoch,id=ship;busy=true;controller=new AbortController();
  try{const d=await request('/api/naves/'+id+'/balance',token,'GET',controller.signal);
   if(e!==epoch)return;
   if(d.nave?.id!==id||!d.balance||!Number.isFinite(d.balance.gen))throw Error('Balance incompatible');
   data=d;status='LECTURA REMOTA';
  }catch(err){if(e!==epoch)return;if(err.status===401||err.status===403){token=null;expiry=0;data=null;status='IDENTIFICACIÓN REQUERIDA';}else status=data?'LECTURA ANTERIOR · SIN ENLACE':'SIN ENLACE';}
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
 function leave(){stop();const old=token;token=null;expiry=0;ship=null;data=null;status='SIN CONEXIÓN';if(old)request('/api/logout',old,'POST').catch(()=>{});notify();}
 function enter(id){if(ship===id){if(!valid()&&status==='LECTURA REMOTA'){data=null;status='IDENTIFICACIÓN REQUERIDA';}notify();return;}leave();ship=id;status='IDENTIFICACIÓN REQUERIDA';notify();}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ship&&valid())refresh();});
 return {enter,leave,login,refresh,get data(){return data;},get status(){return status;},get authorized(){return !!valid();}};
})();
