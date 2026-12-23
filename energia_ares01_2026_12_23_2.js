'use strict';
// Terminal de consulta. No inicia, sincroniza ni avanza la misión.
const crewBase='https://ares-motor.morales-chema.workers.dev';
const ce=id=>document.getElementById(id);
let crewToken=null,crewExpiry=0,crewBusy=false,crewEpoch=0,crewSamples=[];
let crewTimer=null;
const crewMessage=s=>{ce('crewEnergyMessage').textContent=s;};
const crewAuthorized=()=>!!crewToken&&Date.now()/1000<crewExpiry&&selectedShip==='ARES-01';
const crewFormat=(v,d=2)=>typeof v==='number'&&Number.isFinite(v)?v.toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d}):'—';
function crewUI(){
 const active=crewAuthorized();
 ce('crewEnergyLogin').hidden=active;ce('crewEnergyData').hidden=!active;
 ce('crewEnergyLogin').querySelector('button').disabled=crewBusy;
 ce('crewRefresh').disabled=crewBusy||!active;
 ce('crewLogout').disabled=!active;
}
function crewClear(){
 crewEpoch++;crewToken=null;crewExpiry=0;crewSamples=[];crewBusy=false;
 clearTimeout(crewTimer);crewTimer=null;
 ce('crewEnergyKey').value='';ce('crewMetrics').replaceChildren();ce('crewSamples').replaceChildren();ce('crewIdentity').textContent='';
 crewUI();
}
async function crewRequest(path,method='GET',credential=crewToken){
 const response=await fetch(crewBase+path,{method,headers:{Authorization:'Bearer '+credential},cache:'no-store'});
 let data;try{data=await response.json();}catch{throw Error('Respuesta inválida (HTTP '+response.status+')');}
 if(!response.ok){const e=Error('HTTP '+response.status+' · '+(data.error||'Error del servidor'));e.status=response.status;throw e;}
 return data;
}
function crewMetric(name,val){
 const box=document.createElement('div'), label=document.createElement('small'), value=document.createElement('strong');
 label.textContent=name;value.textContent=val;box.append(label,value);return box;
}
function crewSample(data){
 const b=data.balance,r=b?.reactor_info,t=data.nave?.tiempo_simulado;
 if(data.nave?.id!=='ARES-01'||!r||typeof t!=='number'||!Number.isFinite(t)||!Number.isFinite(b.gen))throw Error('Balance de ARES-01 incompleto o incompatible.');
 return {t:Math.round(t*3600*1000)/1000,eta:r.rendimiento_electrico==null?null:r.rendimiento_electrico*100,available:r.potencia_disponible_kw,gen:b.gen,thermal:b.thermal,recovered:b.recovered,reject:r.rechazo_directo_kw};
}
function crewRender(data){
 const b=data.balance,r=b.reactor_info,s=crewSample(data);
 ce('crewIdentity').textContent=[r.serial_reactor||'RN sin identificación',r.serial_brayton||'BR sin identificación',r.modelo_activo?'MODELO DINÁMICO ACTIVO':'MODELO NOMINAL',r.salida_energizada?'SALIDA ENERGIZADA':'SALIDA NO ENERGIZADA',data.nave.reloj_pausado?'RELOJ INDIVIDUAL PAUSADO':'RELOJ INDIVIDUAL NO PAUSADO'].join(' · ');
 const metrics=[
 ['TIEMPO SIMULADO',crewFormat(s.t,1)+' s'],['RENDIMIENTO ELÉCTRICO',s.eta===null?'NO OPERATIVO':crewFormat(s.eta,4)+' %'],
 ['POTENCIA ELÉCTRICA GENERADA',crewFormat(s.gen)+' kW'],['POTENCIA ELÉCTRICA DISPONIBLE',crewFormat(s.available)+' kW'],
 ['POTENCIA TÉRMICA',crewFormat(s.thermal)+' kW'],['CALOR RESIDUAL',crewFormat(b.waste)+' kW'],
 ['CALOR RECUPERADO',crewFormat(s.recovered)+' kW'],['RECHAZO TÉRMICO DIRECTO',crewFormat(s.reject)+' kW'],
 ['DEMANDA ELÉCTRICA',crewFormat(b.demand)+' kW'],['SUMINISTRO ELÉCTRICO',crewFormat(b.served)+' kW'],
 ['DÉFICIT ELÉCTRICO',crewFormat(b.deficit)+' kW'],['DÉFICIT TÉRMICO',crewFormat(r.deficit_termico_kw)+' kW'],
 ['SALIDA ELÉCTRICA',crewFormat(r.tension_salida_v,0)+' V · '+crewFormat(r.frecuencia_salida_hz,0)+' Hz · '+crewFormat(r.fases,0)+' fases'],
 ['BATERÍAS',crewFormat(b.state?.banks?.reduce((a,v)=>a+v,0))+' kWh'],['APORTE PEM',crewFormat(b.fuel)+' kW']
 ];
 ce('crewMetrics').replaceChildren(...metrics.map(([n,v])=>crewMetric(n,v)));
 if(crewSamples.length&&s.t<crewSamples.at(-1).t)crewSamples=[];
 if(crewSamples.at(-1)?.t===s.t)crewSamples[crewSamples.length-1]=s;else crewSamples.push(s);
 if(crewSamples.length>120)crewSamples.shift();
 const rows=[...crewSamples].reverse().map(x=>{
  const tr=document.createElement('tr');
  for(const [v,d] of [[x.t,1],[x.eta,4],[x.available,2],[x.gen,2],[x.thermal,2],[x.recovered,2],[x.reject,2]]){const td=document.createElement('td');td.textContent=crewFormat(v,d);tr.append(td);}
  return tr;
 });
 ce('crewSamples').replaceChildren(...rows);crewPlot();
}
function crewPlot(){
 const canvas=ce('crewChart'),ctx=canvas.getContext('2d');if(!ctx)return;
 const W=canvas.width,H=canvas.height,L=76,R=24,T=22,B=46;
 ctx.clearRect(0,0,W,H);ctx.font='13px monospace';ctx.textAlign='right';ctx.fillStyle='#a3b7a5';
 const valid=crewSamples.filter(s=>Number.isFinite(s.eta));
 if(!valid.length){ce('crewChartNote').textContent='Sin lecturas de rendimiento operativo.';return;}
 const minT=crewSamples[0].t,maxT=crewSamples.at(-1).t;
 const minY=Math.floor(Math.min(...valid.map(s=>s.eta))*10-1)/10,maxY=Math.ceil(Math.max(...valid.map(s=>s.eta))*10+1)/10;
 const x=t=>L+(maxT===minT?.5:(t-minT)/(maxT-minT))*(W-L-R);
 const y=v=>T+(maxY-v)/(maxY-minY)*(H-T-B);
 for(let i=0;i<5;i++){const v=minY+(maxY-minY)*i/4,yy=y(v);ctx.strokeStyle='#31523a';ctx.beginPath();ctx.moveTo(L,yy);ctx.lineTo(W-R,yy);ctx.stroke();ctx.fillText(crewFormat(v,3)+' %',L-7,yy+4);}
 ctx.textAlign='center';
 for(const t of (minT===maxT?[minT]:[minT,(minT+maxT)/2,maxT]))ctx.fillText(crewFormat(t,1)+' s',x(t),H-20);
 ctx.strokeStyle='#9af7a6';ctx.fillStyle='#9af7a6';ctx.lineWidth=2;let prev=null;
 for(const s of crewSamples){if(!Number.isFinite(s.eta)){prev=null;continue;}if(prev){ctx.beginPath();ctx.moveTo(x(prev.t),y(prev.eta));ctx.lineTo(x(s.t),y(s.eta));ctx.stroke();}ctx.beginPath();ctx.arc(x(s.t),y(s.eta),3,0,Math.PI*2);ctx.fill();prev=s;}
 ctx.lineWidth=1;
 ce('crewChartNote').textContent=crewSamples.length===1?'Una medida. Avanza ARES-01 desde el reloj docente y actualiza aquí para obtener otra.':crewSamples.length+' instantes registrados (máximo 120; sin persistencia histórica).';
}
async function crewRefresh(){
 if(!crewAuthorized())return;
 const epoch=crewEpoch,data=await crewRequest('/api/naves/ARES-01/balance');
 if(epoch!==crewEpoch||!crewAuthorized())return;
 crewRender(data);crewMessage('Lectura recibida del servidor. No se ha avanzado la misión.');
}
async function crewRun(work){
 if(crewBusy||selectedShip!=='ARES-01')return;
 const epoch=crewEpoch;crewBusy=true;crewUI();
 try{await work(epoch);}catch(e){if(epoch===crewEpoch){if(e.status===401&&crewToken)crewClear();crewMessage(e.message||'Error de conexión');}}
 finally{if(epoch===crewEpoch){crewBusy=false;crewUI();}}
}
async function closeCrewEnergySession(){
 const token=crewToken;crewClear();crewMessage('Sesión de tripulación cerrada.');
 if(token){try{await crewRequest('/api/logout','POST',token);}catch{if(!crewToken)crewMessage('Sesión local cerrada; no se pudo verificar la revocación en servidor.');}}
}
function openCrewEnergy(){
 if(selectedShip!=='ARES-01')return;
 if(crewToken&&!crewAuthorized())crewClear();
 crewUI();ce('crewEnergyTerminal').showModal();
 if(crewAuthorized())crewRun(()=>crewRefresh());else crewMessage('Introduce la clave de tripulación configurada en Cloudflare.');
}
ce('crewEnergyLogin').addEventListener('submit',e=>{
 e.preventDefault();const key=ce('crewEnergyKey').value;ce('crewEnergyKey').value='';
 if(!key)return;
 crewRun(async epoch=>{
  const data=await crewRequest('/api/login/ARES-01','POST',key);
  if(data.rol!=='TRIPULACION'||data.nave_id!=='ARES-01'||!data.token||!Number.isFinite(data.expira)||data.expira<=Date.now()/1000)throw Error('El servidor no ha confirmado una sesión ARES-01 válida.');
  if(epoch!==crewEpoch||selectedShip!=='ARES-01'){await crewRequest('/api/logout','POST',data.token);return;}
  crewToken=data.token;crewExpiry=data.expira;
  crewTimer=setTimeout(()=>{if(crewEpoch===epoch){crewClear();crewMessage('Sesión caducada. Identifícate de nuevo.');}},Math.max(0,crewExpiry*1000-Date.now()));
  await crewRefresh();
 });
});
ce('crewRefresh').addEventListener('click',()=>crewRun(()=>crewRefresh()));
ce('crewLogout').addEventListener('click',closeCrewEnergySession);
// Sondeo de solo lectura, una vez por minuto y exclusivamente mientras se ve el terminal.
function crewAutoRead(){
 if(ce('crewEnergyTerminal').open && !document.hidden && crewAuthorized() && !crewBusy)
  crewRun(()=>crewRefresh());
}
setInterval(crewAutoRead,60000);
document.addEventListener('visibilitychange',crewAutoRead);
