window.AresTerminal=(()=>{
 const names=['GENERAL','REACTOR','REDES','CARGAS','BATERÍAS','PEM','TÉRMICO','GRÁFICAS','DIAG.'];
 let active=0, mode='page';
 const canvas=()=>document.getElementById('energySynoptic');
 function render(){if(!canvas()||canvas().hidden)return;window.AresSinoptico.render(active,mode,names);}
 function enter(id){active=0;mode='page';window.AresTelemetria.enter(id);render();}
 function leave(){window.AresTelemetria.leave();const d=document.getElementById('energyTelemetryLogin');if(d.open)d.close();}
 function action(a){if(a==='prev'||a==='next'){active=(active+(a==='next'?1:8))%9;mode='page';}else if(a==='menu'){mode=mode==='menu'?'page':'menu';}else if(a==='help'){mode=mode==='help'?'page':'help';}else if(a==='connect'){if(window.AresTelemetria.authorized)window.AresTelemetria.refresh();else document.getElementById('energyTelemetryLogin').showModal();}render();}
 document.getElementById('energyTelemetryForm').addEventListener('submit',async e=>{e.preventDefault();const input=document.getElementById('energyTelemetryKey'),button=e.target.querySelector('button');const key=input.value;input.value='';button.disabled=true;try{if(await window.AresTelemetria.login(key))document.getElementById('energyTelemetryLogin').close();else document.getElementById('energyTelemetryError').textContent=window.AresTelemetria.status;}finally{button.disabled=false;}});
 return {enter,leave,action,render};
})();
